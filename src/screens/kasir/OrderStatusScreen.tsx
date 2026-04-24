import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  FlatList,
  Modal,
  ScrollView,
  Alert,
} from 'react-native';
import {COLORS, SIZES} from '../../theme';
import {db} from '../../firebase';
import {Transaksi} from '../../types';
import AsyncStorage from '@react-native-async-storage/async-storage';

const OrderStatusScreen = ({navigation}: any) => {
  const [noMeja, setNoMeja] = useState('');
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState<Transaksi[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [userData, setUserData] = useState<any>(null);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', async () => {
      try {
        const sessionStr = await AsyncStorage.getItem('userSession');
        if (sessionStr) {
          setUserData(JSON.parse(sessionStr));
        } else {
          setUserData(null);
        }
      } catch (e) {
        console.error('Failed to parse session', e);
      }
    });
    return unsubscribe;
  }, [navigation]);

  // Form Feedback
  const [showFeedback, setShowFeedback] = useState(false);
  const [fNama, setFNama] = useState('');
  const [fNoMeja, setFNoMeja] = useState('');
  const [fPesanan, setFPesanan] = useState('');
  const [fRating, setFRating] = useState(0);
  const [fDeskripsi, setFDeskripsi] = useState('');
  const [fLoading, setFLoading] = useState(false);

  // Jika noMeja kosong, reset pencarian
  useEffect(() => {
    if (!noMeja.trim()) {
      setOrders([]);
      setHasSearched(false);
    }
  }, [noMeja]);

  const handleCekStatus = async () => {
    if (!noMeja.trim()) return;

    setLoading(true);
    setHasSearched(true);
    try {
      // Ambil transaksi hari ini untuk meja tersebut
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const snapshot = await db
        .collection('transaksi')
        .where('no_meja', '==', noMeja.trim())
        .where('tanggal', '>=', today)
        .orderBy('tanggal', 'desc')
        .get();

      const data: Transaksi[] = [];
      snapshot.forEach((doc: any) => {
        data.push({id: doc.id, ...doc.data()} as Transaksi);
      });
      setOrders(data);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleKirimFeedback = async () => {
    if (!fDeskripsi.trim() || fRating === 0) {
      Alert.alert('Oops!', 'Rating bintang dan deskripsi wajib diisi ya!');
      return;
    }

    setFLoading(true);
    try {
      await db.collection('feedback').add({
        nama: fNama.trim() || 'Anonim',
        no_meja: fNoMeja.trim() || '-',
        pesanan: fPesanan.trim() || '-',
        rating: fRating,
        deskripsi: fDeskripsi.trim(),
        tanggal: new Date(),
        status: 'baru',
      });
      
      setShowFeedback(false);
      setFNama('');
      setFNoMeja('');
      setFPesanan('');
      setFRating(0);
      setFDeskripsi('');
      Alert.alert('Terima Kasih! 🐰💖', 'Masukan Anda sangat berarti bagi BunnyBites.');
    } catch (e: any) {
      Alert.alert('Gagal', 'Gagal mengirim masukan. Coba lagi nanti.');
    } finally {
      setFLoading(false);
    }
  };

  const getStatusDisplay = (status: string) => {
    switch (status) {
      case 'menunggu':
        return {label: '⏳ Menunggu Pembayaran/Koki', color: COLORS.statusMenunggu, bg: COLORS.statusMenungguBg};
      case 'diproses':
        return {label: '🔥 Sedang Dimasak', color: COLORS.statusDiproses, bg: COLORS.statusDiprosesBg};
      case 'selesai':
        return {label: '✅ Selesai / Lunas', color: COLORS.statusSelesai, bg: COLORS.statusSelesaiBg};
      case 'dibatalkan':
        return {label: '❌ Dibatalkan', color: COLORS.statusDibatalkan, bg: COLORS.statusDibatalkanBg};
      default:
        return {label: status, color: '#333', bg: '#EEE'};
    }
  };

  const renderOrder = ({item, index}: {item: Transaksi; index: number}) => {
    const statusObj = getStatusDisplay(item.status);
    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.orderTitle}>Pesanan atas nama {item.nama_pemesan}</Text>
          <Text style={styles.orderTotal}>Rp {item.total.toLocaleString('id-ID')}</Text>
        </View>

        <View style={styles.itemsContainer}>
          {item.items.map((prod, i) => (
            <Text key={i} style={styles.itemText}>• {prod.qty}x {prod.nama_produk}</Text>
          ))}
        </View>

        <View style={[styles.statusBadge, {backgroundColor: statusObj.bg}]}>
          <Text style={[styles.statusText, {color: statusObj.color}]}>{statusObj.label}</Text>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Cari Pesanan Saya</Text>
        <Text style={styles.subtitle}>Masukkan nomor meja Anda untuk melihat status pesanan hari ini.</Text>
      </View>

      <View style={styles.searchContainer}>
        <TextInput
          style={styles.input}
          placeholder="Contoh: 5"
          placeholderTextColor={COLORS.textMuted}
          value={noMeja}
          onChangeText={setNoMeja}
          keyboardType="numeric"
          maxLength={3}
        />
        <TouchableOpacity style={styles.searchBtn} onPress={handleCekStatus} disabled={loading || !noMeja.trim()}>
          {loading ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <Text style={styles.searchBtnText}>Cari</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Search Result */}
      <View style={styles.resultsContainer}>
        {hasSearched && (
          orders.length > 0 ? (
            <FlatList
              data={orders}
              keyExtractor={item => item.id}
              renderItem={renderOrder}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{paddingBottom: 20}}
            />
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>🔍</Text>
              <Text style={styles.emptyTitle}>Pesanan Tidak Ditemukan</Text>
              <Text style={styles.emptySubtitle}>Tidak ada pesanan aktif untuk Meja {noMeja}</Text>
            </View>
          )
        )}
      </View>

      {/* Banner: Guest vs Member */}
      {!userData ? (
        <TouchableOpacity
          style={styles.loginBanner}
          onPress={() => navigation.navigate('Profil')}>
          <Text style={styles.loginBannerText}>Ingin simpan riwayat pesananmu? Yuk Login/Daftar! 🐰</Text>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity
          style={[styles.loginBanner, { backgroundColor: '#E8F5E9' }]}
          onPress={() => navigation.navigate('Profil')}>
          <Text style={[styles.loginBannerText, { color: '#2E7D32' }]}>Hai {userData.nama}! Lihat Riwayat Pesananmu →</Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity style={styles.feedbackLink} onPress={() => setShowFeedback(true)}>
        <Text style={styles.feedbackLinkText}>Kirim masukan atau komplain?</Text>
      </TouchableOpacity>

      {/* Modal Feedback */}
      <Modal visible={showFeedback} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>📝 Kirim Masukan</Text>
            <Text style={styles.modalSubtitle}>Bantu BunnyBites jadi lebih baik!</Text>

            <ScrollView showsVerticalScrollIndicator={false} style={{width: '100%'}}>
              <Text style={styles.label}>Nama (Opsional)</Text>
              <TextInput style={styles.modalInput} placeholder="Nama/Anonim" value={fNama} onChangeText={setFNama} />

              <Text style={styles.label}>Nomor Meja (Opsional)</Text>
              <TextInput style={styles.modalInput} placeholder="Cth: 5" keyboardType="numeric" value={fNoMeja} onChangeText={setFNoMeja} />

              <Text style={styles.label}>Pesanan Terkait (Opsional)</Text>
              <TextInput style={styles.modalInput} placeholder="Cth: Nasi Goreng Kelinci" value={fPesanan} onChangeText={setFPesanan} />

              <Text style={styles.label}>Rating (Wajib)</Text>
              <View style={styles.ratingContainer}>
                {[1, 2, 3, 4, 5].map(star => (
                   <TouchableOpacity key={star} onPress={() => setFRating(star)}>
                     <Text style={[styles.starText, fRating >= star ? styles.starActive : styles.starInactive]}>⭐</Text>
                   </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Deskripsi (Wajib)</Text>
              <TextInput 
                style={[styles.modalInput, styles.textArea]} 
                placeholder="Ceritakan pengalamanmu..." 
                value={fDeskripsi} 
                onChangeText={setFDeskripsi} 
                multiline 
                numberOfLines={4} 
              />

              <TouchableOpacity style={styles.kirimBtn} onPress={handleKirimFeedback} disabled={fLoading}>
                {fLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.kirimBtnText}>🚀 Kirim Sekarang</Text>}
              </TouchableOpacity>

              <TouchableOpacity style={styles.batalBtn} onPress={() => setShowFeedback(false)} disabled={fLoading}>
                <Text style={styles.batalBtnText}>Batal</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

    </View>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: COLORS.bgPink},
  header: {
    padding: 20,
    backgroundColor: COLORS.white,
    borderBottomLeftRadius: SIZES.borderRadiusLarge,
    borderBottomRightRadius: SIZES.borderRadiusLarge,
    elevation: 3,
    marginBottom: 15,
  },
  title: {fontSize: 22, fontWeight: '800', color: COLORS.primary, marginBottom: 5},
  subtitle: {fontSize: 14, color: COLORS.textMedium},
  searchContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 15,
    gap: 10,
  },
  input: {
    flex: 1,
    height: 50,
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: SIZES.borderRadius,
    paddingHorizontal: 15,
    fontSize: 16,
    color: COLORS.textDark,
  },
  searchBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 25,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: SIZES.borderRadius,
    elevation: 3,
  },
  searchBtnText: {color: COLORS.white, fontSize: 16, fontWeight: '700'},
  listContent: {padding: 15},
  resultsContainer: {
    flex: 1, // Allow results to take available space
    paddingHorizontal: 15,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.borderRadiusLarge,
    padding: 20,
    marginBottom: 15,
    borderWidth: 2,
    borderColor: COLORS.border,
    elevation: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.yellowLight,
    paddingBottom: 10,
  },
  orderTitle: {fontSize: 16, fontWeight: '700', color: COLORS.textDark, flex: 1},
  orderTotal: {fontSize: 16, fontWeight: '700', color: COLORS.green},
  itemsContainer: {marginBottom: 15},
  itemText: {fontSize: 14, color: COLORS.textMedium, marginBottom: 4},
  statusBadge: {
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: SIZES.borderRadius,
    alignItems: 'center',
  },
  statusText: {fontSize: 14, fontWeight: '700'},
  emptyState: {flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40},
  emptyIcon: {fontSize: 60, marginBottom: 15},
  emptyTitle: {fontSize: 20, fontWeight: '700', color: COLORS.primary, marginBottom: 8},
  emptySubtitle: {fontSize: 14, color: COLORS.textMuted, textAlign: 'center'},
  detailDate: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  loginBanner: {
    backgroundColor: COLORS.white,
    padding: 15,
    borderTopWidth: 1,
    borderTopColor: COLORS.yellowLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginBannerText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  feedbackLink: {
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 5,
  },
  feedbackLinkText: {
    color: COLORS.textMuted,
    fontSize: 12,
    textDecorationLine: 'underline',
  },
  // Modal Styles
  modalOverlay: {flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20},
  modalContent: {width: '100%', backgroundColor: COLORS.white, borderRadius: SIZES.borderRadiusLarge, padding: 25, alignItems: 'center', maxHeight: '80%'},
  modalTitle: {fontSize: 20, fontWeight: '800', color: COLORS.primary, marginBottom: 5},
  modalSubtitle: {fontSize: 13, color: COLORS.textMedium, marginBottom: 20},
  label: {alignSelf: 'flex-start', fontSize: 13, fontWeight: '600', color: COLORS.textMedium, marginBottom: 5, marginTop: 10},
  modalInput: {width: '100%', borderWidth: 1, borderColor: COLORS.border, borderRadius: SIZES.borderRadius, padding: 12, fontSize: 14, color: COLORS.textDark, backgroundColor: COLORS.bgPink + '30'},
  textArea: {height: 80, textAlignVertical: 'top'},
  ratingContainer: {flexDirection: 'row', gap: 10, alignSelf: 'center', marginVertical: 10},
  starText: {fontSize: 32},
  starActive: {opacity: 1},
  starInactive: {opacity: 0.3},
  kirimBtn: {backgroundColor: COLORS.primary, width: '100%', paddingVertical: 14, borderRadius: SIZES.borderRadius, alignItems: 'center', marginTop: 25},
  kirimBtnText: {color: COLORS.white, fontSize: 16, fontWeight: '700'},
  batalBtn: {backgroundColor: 'transparent', width: '100%', paddingVertical: 12, borderRadius: SIZES.borderRadius, alignItems: 'center', marginTop: 10},
  batalBtnText: {color: COLORS.textMedium, fontSize: 14, fontWeight: '700'},
});

export default OrderStatusScreen;
