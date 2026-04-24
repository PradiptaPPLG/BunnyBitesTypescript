import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {COLORS, SIZES} from '../../theme';
import {db} from '../../firebase';
import {Transaksi, CartItem, Produk} from '../../types';
import {useCart} from '../../components/CartContext';

const ProfileScreen = ({navigation}: any) => {
  const {replaceCart} = useCart();
  const [userData, setUserData] = useState<any>(null);
  const [history, setHistory] = useState<Transaksi[]>([]);
  const [loading, setLoading] = useState(true);
  const [reordering, setReordering] = useState(false);

  useEffect(() => {
    const fetchSessionAndHistory = async () => {
      setLoading(true);
      try {
        const sessionStr = await AsyncStorage.getItem('userSession');
        if (!sessionStr) {
          setUserData(null);
          setLoading(false);
          return;
        }

        const user = JSON.parse(sessionStr);
        setUserData(user);

        // Fetch User's History
        const snapshot = await db
          .collection('transaksi')
          .where('id_user', '==', user.id)
          .get();

        const data: Transaksi[] = [];
        snapshot.forEach((doc: any) => {
          data.push({id: doc.id, ...doc.data()} as Transaksi);
        });

        // Sort client-side agar tidak perlu buat Composite Index di Firebase Console
        data.sort((a, b) => {
          const dateA = a.tanggal?.toDate ? a.tanggal.toDate() : new Date(a.tanggal);
          const dateB = b.tanggal?.toDate ? b.tanggal.toDate() : new Date(b.tanggal);
          return dateB.getTime() - dateA.getTime();
        });

        setHistory(data);
      } catch (err) {
        console.error('Error fetching profile', err);
      } finally {
        setLoading(false);
      }
    };

    const unsubscribe = navigation.addListener('focus', fetchSessionAndHistory);
    return unsubscribe;
  }, [navigation]);

  const handleLogout = async () => {
    Alert.alert('Konfirmasi Logout', 'Apakah Anda yakin ingin keluar?', [
      {text: 'Batal', style: 'cancel'},
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await AsyncStorage.removeItem('userSession');
          setUserData(null);
          setHistory([]);
          navigation.replace('Login');
        },
      },
    ]);
  };

  const handleReorder = async (transaction: Transaksi) => {
    setReordering(true);
    try {
      const newCartItems: CartItem[] = [];
      let adaYangKosong = false;

      for (const item of transaction.items) {
        const doc = await db.collection('produk').doc(item.id_produk).get();
        if (doc.exists) {
          const produkData = doc.data();
          if (produkData && produkData.status === 'aktif') {
            newCartItems.push({
              produk: {id: doc.id, ...produkData} as Produk,
              qty: item.qty,
            });
          } else {
            adaYangKosong = true;
          }
        } else {
          adaYangKosong = true;
        }
      }

      if (newCartItems.length === 0) {
        Alert.alert('Oops!', 'Mohon maaf, semua produk di pesanan ini sudah tidak tersedia.');
        return;
      }

      if (adaYangKosong) {
        Alert.alert(
          'Info',
          'Beberapa produk di pesanan ini sudah tidak tersedia dan tidak dimasukkan ke keranjang.'
        );
      }

      // Replace cart and navigate
      replaceCart(newCartItems);
      navigation.navigate('Transaksi');
    } catch (err: any) {
      Alert.alert('Error', 'Gagal memproses Re-Order: ' + err.message);
    } finally {
      setReordering(false);
    }
  };

  const renderHistoryItem = ({item}: {item: Transaksi}) => {
    const isCompleted = item.status === 'selesai';
    const date = item.tanggal?.toDate ? item.tanggal.toDate() : new Date(item.tanggal);
    const dateStr = date.toLocaleDateString('id-ID', {day: '2-digit', month: 'short', year: 'numeric'});

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.dateText}>{dateStr}</Text>
          <View
            style={[
              styles.statusBadge,
              {backgroundColor: isCompleted ? COLORS.statusSelesaiBg : COLORS.statusMenungguBg},
            ]}>
            <Text
              style={[
                styles.statusText,
                {color: isCompleted ? COLORS.statusSelesai : COLORS.statusMenunggu},
              ]}>
              {item.status.toUpperCase()}
            </Text>
          </View>
        </View>

        <View style={styles.itemsContainer}>
          {item.items.map((prod, i) => (
            <Text key={i} style={styles.itemText}>
              • {prod.qty}x {prod.nama_produk}
            </Text>
          ))}
        </View>

        <View style={styles.cardFooter}>
          <Text style={styles.totalText}>Rp {item.total.toLocaleString('id-ID')}</Text>
          <TouchableOpacity
            style={styles.reorderBtn}
            onPress={() => handleReorder(item)}
            disabled={reordering}>
            <Text style={styles.reorderBtnText}>🔄 Pesan Lagi</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // Guest View
  if (!loading && !userData) {
    return (
      <View style={styles.guestContainer}>
        <Text style={styles.guestIcon}>🐰👤</Text>
        <Text style={styles.guestTitle}>Daftar Jadi Member Yuk!</Text>
        <Text style={styles.guestSubtitle}>
          Nikmati kemudahan pesan-ulang (Re-Order) dan lihat riwayat seluruh transaksi Anda.
        </Text>
        <TouchableOpacity
          style={styles.loginBtn}
          onPress={() => navigation.navigate('Login')}>
          <Text style={styles.loginBtnText}>Login / Daftar Sekarang</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Member View
  return (
    <View style={styles.container}>
      {loading ? (
        <ActivityIndicator size="large" color={COLORS.primary} style={{marginTop: 50}} />
      ) : (
        <>
          <View style={styles.headerProfile}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{userData?.nama?.charAt(0).toUpperCase() || 'B'}</Text>
            </View>
            <View style={{flex: 1}}>
              <Text style={styles.profileName}>{userData?.nama}</Text>
              <Text style={styles.profileUsername}>@{userData?.username}</Text>
            </View>
            <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
              <Text style={styles.logoutText}>Logout</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.historySection}>
            <Text style={styles.sectionTitle}>🛒 Riwayat Pesanan Anda</Text>
            {history.length > 0 ? (
              <FlatList
                data={history}
                keyExtractor={item => item.id}
                renderItem={renderHistoryItem}
                contentContainerStyle={{paddingBottom: 20}}
                showsVerticalScrollIndicator={false}
              />
            ) : (
              <View style={styles.emptyHistory}>
                <Text style={styles.emptyIcon}>📜</Text>
                <Text style={styles.emptyText}>Belum ada riwayat pesanan.</Text>
                <Text style={styles.emptySubText}>Yuk mulai pesan menu favoritmu!</Text>
              </View>
            )}
          </View>
        </>
      )}

      {/* Reordering Overlay */}
      {reordering && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Menyiapkan keranjang...</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bgPink,
  },
  guestContainer: {
    flex: 1,
    backgroundColor: COLORS.bgPink,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  guestIcon: {
    fontSize: 80,
    marginBottom: 20,
  },
  guestTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.primary,
    marginBottom: 10,
    textAlign: 'center',
  },
  guestSubtitle: {
    fontSize: 15,
    color: COLORS.textDark,
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 22,
  },
  loginBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    paddingHorizontal: 30,
    borderRadius: 16,
    shadowColor: COLORS.primary,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  loginBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
  headerProfile: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    backgroundColor: COLORS.white,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: COLORS.primary,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  avatarText: {
    color: COLORS.white,
    fontSize: 24,
    fontWeight: '800',
  },
  profileName: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textDark,
  },
  profileUsername: {
    fontSize: 14,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  logoutBtn: {
    backgroundColor: '#FFE5E5',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  logoutText: {
    color: '#D8000C',
    fontWeight: '700',
    fontSize: 13,
  },
  historySection: {
    flex: 1,
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textDark,
    marginBottom: 15,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 16,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  dateText: {
    fontSize: 14,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  itemsContainer: {
    marginBottom: 15,
  },
  itemText: {
    fontSize: 14,
    color: COLORS.textDark,
    marginBottom: 4,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    paddingTop: 12,
  },
  totalText: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.primary,
  },
  reorderBtn: {
    backgroundColor: '#E8F5E9',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  reorderBtnText: {
    color: '#2E7D32',
    fontWeight: '700',
    fontSize: 13,
  },
  emptyHistory: {
    alignItems: 'center',
    marginTop: 40,
  },
  emptyIcon: {
    fontSize: 60,
    marginBottom: 15,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textDark,
  },
  emptySubText: {
    fontSize: 14,
    color: COLORS.textMuted,
    marginTop: 5,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 999,
  },
  loadingText: {
    marginTop: 10,
    fontWeight: '600',
    color: COLORS.primary,
  },
});

export default ProfileScreen;
