import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import {COLORS, SIZES} from '../../theme';
import {db} from '../../firebase';
import {useCart} from '../../components/CartContext';
import AsyncStorage from '@react-native-async-storage/async-storage';

const TransaksiScreen = ({navigation}: any) => {
  const {cart, updateQty, removeFromCart, clearCart, getSubtotal, getPPN, getTotal} = useCart();
  const [namaPemesan, setNamaPemesan] = useState('');
  const [noMeja, setNoMeja] = useState('');
  const [metodePembayaran, setMetodePembayaran] = useState<'cash' | 'qris' | ''>('');
  const [kodeKupon, setKodeKupon] = useState('');
  const [kuponData, setKuponData] = useState<any>(null);
  const [kuponMsg, setKuponMsg] = useState('');
  const [kuponStatus, setKuponStatus] = useState<'success' | 'error' | ''>('');
  const [loading, setLoading] = useState(false);
  const [checkingKupon, setCheckingKupon] = useState(false);
  const [userData, setUserData] = useState<any>(null);

  useEffect(() => {
    const checkSession = async () => {
      try {
        const sessionStr = await AsyncStorage.getItem('userSession');
        if (sessionStr) {
          const user = JSON.parse(sessionStr);
          setUserData(user);
          setNamaPemesan(user.nama || '');
        }
      } catch (e) {
        console.error('Failed to parse session', e);
      }
    };
    checkSession();
  }, []);

  const subtotal = getSubtotal();
  const diskonAmount = kuponData ? subtotal * (kuponData.diskon_persen / 100) : 0;
  const ppn = (subtotal - diskonAmount) * 0.11;
  const grandTotal = subtotal - diskonAmount + ppn;

  const formatRupiah = (num: number) =>
    'Rp ' + Math.round(num).toLocaleString('id-ID');

  const handleCekKupon = async () => {
    if (!kodeKupon.trim()) {
      setKuponMsg('Masukkan kode kupon dulu!');
      setKuponStatus('error');
      return;
    }

    setCheckingKupon(true);
    try {
      const today = new Date();
      const snapshot = await db
        .collection('kupon')
        .where('kode_kupon', '==', kodeKupon.trim().toUpperCase())
        .where('status', '==', 'aktif')
        .get();

      if (snapshot.empty) {
        setKuponMsg('Kode kupon tidak valid atau sudah kadaluarsa');
        setKuponStatus('error');
        setKuponData(null);
      } else {
        const doc = snapshot.docs[0];
        const data = doc.data();
        const startDate = data.tanggal_mulai?.toDate?.() || new Date(data.tanggal_mulai);
        const endDate = data.tanggal_kadaluarsa?.toDate?.() || new Date(data.tanggal_kadaluarsa);

        if (today < startDate || today > endDate) {
          setKuponMsg('Kupon sudah kadaluarsa');
          setKuponStatus('error');
          setKuponData(null);
        } else if (data.digunakan_oleh) {
          setKuponMsg('Kupon sudah pernah digunakan');
          setKuponStatus('error');
          setKuponData(null);
        } else {
          setKuponData({id: doc.id, ...data});
          setKuponMsg(`Kupon valid! Diskon ${data.diskon_persen}%`);
          setKuponStatus('success');
        }
      }
    } catch (err: any) {
      setKuponMsg('Error: ' + err.message);
      setKuponStatus('error');
    } finally {
      setCheckingKupon(false);
    }
  };

  const handleBayar = async () => {
    if (cart.length === 0) {
      Alert.alert('Keranjang Kosong', 'Tambahkan produk dulu!');
      return;
    }
    if (!namaPemesan.trim()) {
      Alert.alert('Oops!', 'Masukkan nama pemesan dulu!');
      return;
    }
    if (!metodePembayaran) {
      Alert.alert('Oops!', 'Pilih metode pembayaran dulu!');
      return;
    }

    setLoading(true);
    try {
      const items = cart.map(item => ({
        id_produk: item.produk.id,
        nama_produk: item.produk.nama_produk,
        harga: item.produk.harga,
        qty: item.qty,
        subtotal: item.produk.harga * item.qty,
      }));

      await db.collection('transaksi').add({
        id_user: userData ? userData.id : '',
        nama_pemesan: namaPemesan.trim(),
        no_meja: noMeja.trim(),
        total: Math.round(grandTotal),
        diskon: Math.round(diskonAmount),
        status: 'menunggu',
        metode_pembayaran: metodePembayaran,
        tanggal: new Date(),
        id_kupon: kuponData?.id || null,
        hidden_koki: false,
        items,
      });

      // Update kupon status if used
      if (kuponData) {
        await db.collection('kupon').doc(kuponData.id).update({
          status: 'terpakai',
          digunakan_oleh: 'mobile_user',
          tanggal_digunakan: new Date(),
        });
      }

      clearCart();
      setNamaPemesan('');
      setNoMeja('');
      setMetodePembayaran('');
      setKodeKupon('');
      setKuponData(null);
      setKuponMsg('');

      const paymentMsg = metodePembayaran === 'cash' 
        ? 'Silakan lakukan pembayaran tunai ke meja Kasir' 
        : 'Silakan siapkan aplikasi DANA/QRIS Anda untuk dipindai oleh Kasir';

      Alert.alert(
        '🐰 Pesanan Berhasil!', 
        `${paymentMsg} dengan menyebutkan Nomor Meja Anda (${noMeja.trim()}).`, 
        [{text: 'Kembali ke Menu', onPress: () => navigation.navigate('Menu')}]
      );
    } catch (err: any) {
      Alert.alert('❌ Gagal', 'Error: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  if (cart.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyIcon}>🐰🛒</Text>
        <Text style={styles.emptyTitle}>Keranjang BunnyBites Kosong</Text>
        <Text style={styles.emptySubtitle}>
          Belum ada item di keranjang. Yuk pilih menu favorit BunnyBites dulu!
        </Text>
        <TouchableOpacity
          style={styles.goMenuBtn}
          onPress={() => navigation.navigate('Menu')}>
          <Text style={styles.goMenuBtnText}>➕ Tambah Menu</Text>
        </TouchableOpacity>
      </View>
    );
  }

    const isFormValid = cart.length > 0 && namaPemesan.trim() && noMeja.trim() && metodePembayaran;

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Ringkasan Pesanan */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>📋 Ringkasan Pesanan</Text>
        <Text style={styles.itemCount}>Total Item: {cart.length} jenis</Text>
      </View>

      {/* Cart Items */}
      <View style={styles.section}>
        <View style={styles.tableHeader}>
          <Text style={[styles.tableHeaderText, {flex: 2}]}>Produk</Text>
          <Text style={[styles.tableHeaderText, {flex: 1}]}>Harga</Text>
          <Text style={[styles.tableHeaderText, {flex: 1}]}>Qty</Text>
          <Text style={[styles.tableHeaderText, {flex: 1}]}>Subtotal</Text>
        </View>
        {cart.map(item => (
          <View key={item.produk.id} style={styles.tableRow}>
            <Text style={[styles.productName, {flex: 2}]} numberOfLines={1}>
              {item.produk.nama_produk}
            </Text>
            <Text style={[styles.priceCol, {flex: 1}]}>
              {formatRupiah(item.produk.harga)}
            </Text>
            <View style={[styles.qtyContainer, {flex: 1}]}>
              <TouchableOpacity
                onPress={() => updateQty(item.produk.id, item.qty - 1)}
                style={styles.qtyBtn}>
                <Text style={styles.qtyBtnText}>−</Text>
              </TouchableOpacity>
              <Text style={styles.qtyText}>{item.qty}</Text>
              <TouchableOpacity
                onPress={() => updateQty(item.produk.id, item.qty + 1)}
                style={styles.qtyBtn}>
                <Text style={styles.qtyBtnText}>+</Text>
              </TouchableOpacity>
            </View>
            <Text style={[styles.subtotalCol, {flex: 1}]}>
              {formatRupiah(item.produk.harga * item.qty)}
            </Text>
          </View>
        ))}
      </View>

      {/* Data Diri */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>💳 Informasi Pesanan</Text>
        
        <Text style={styles.inputLabel}>Nomor Meja</Text>
        <TextInput
          style={styles.textInput}
          placeholder="Contoh: 5"
          placeholderTextColor={COLORS.textMuted}
          value={noMeja}
          onChangeText={setNoMeja}
          keyboardType="numeric"
          maxLength={3}
        />

        <Text style={[styles.inputLabel, {marginTop: 10}]}>Nama Lengkap</Text>
        <TextInput
          style={styles.textInput}
          placeholder="Masukkan nama pemesan..."
          placeholderTextColor={COLORS.textMuted}
          value={namaPemesan}
          onChangeText={setNamaPemesan}
        />
        
        <Text style={[styles.inputLabel, {marginTop: 15}]}>Metode Pembayaran</Text>
        <View style={styles.paymentMethodContainer}>
          <TouchableOpacity 
            style={[styles.paymentBtn, metodePembayaran === 'cash' && styles.paymentBtnActive]}
            onPress={() => setMetodePembayaran('cash')}>
            <Text style={[styles.paymentBtnText, metodePembayaran === 'cash' && styles.paymentBtnTextActive]}>💵 Cash di Kasir</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.paymentBtn, metodePembayaran === 'qris' && styles.paymentBtnActive]}
            onPress={() => setMetodePembayaran('qris')}>
            <Text style={[styles.paymentBtnText, metodePembayaran === 'qris' && styles.paymentBtnTextActive]}>📱 DANA (QRIS)</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Kupon */}
      <View style={styles.section}>
        <Text style={styles.kuponLabel}>🎫 Kode Kupon (opsional)</Text>
        <View style={styles.kuponRow}>
          <TextInput
            style={styles.kuponInput}
            placeholder="Masukkan kode kupon..."
            placeholderTextColor={COLORS.textMuted}
            value={kodeKupon}
            onChangeText={setKodeKupon}
            autoCapitalize="characters"
          />
          <TouchableOpacity
            style={styles.kuponBtn}
            onPress={handleCekKupon}
            disabled={checkingKupon}>
            {checkingKupon ? (
              <ActivityIndicator color={COLORS.white} size="small" />
            ) : (
              <Text style={styles.kuponBtnText}>Cek</Text>
            )}
          </TouchableOpacity>
        </View>
        {kuponMsg ? (
          <Text
            style={[
              styles.kuponMsg,
              {color: kuponStatus === 'success' ? COLORS.green : COLORS.error},
            ]}>
            {kuponMsg}
          </Text>
        ) : null}
      </View>

      {/* Payment Summary */}
      <View style={styles.summarySection}>
        <Text style={styles.summaryTitle}>📊 Rincian Pembayaran</Text>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Subtotal</Text>
          <Text style={styles.summaryValue}>{formatRupiah(subtotal)}</Text>
        </View>
        {diskonAmount > 0 && (
          <View style={styles.summaryRow}>
            <Text style={[styles.summaryLabel, {color: COLORS.kuponPurple}]}>
              Diskon ({kuponData?.diskon_persen}%)
            </Text>
            <Text style={[styles.summaryValue, {color: COLORS.kuponPurple}]}>
              - {formatRupiah(diskonAmount)}
            </Text>
          </View>
        )}
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>PPN (11%)</Text>
          <Text style={[styles.summaryValue, {color: '#4a90e2'}]}>
            {formatRupiah(ppn)}
          </Text>
        </View>
        <View style={[styles.summaryRow, styles.totalRow]}>
          <Text style={styles.totalLabel}>TOTAL</Text>
          <Text style={styles.totalValue}>{formatRupiah(grandTotal)}</Text>
        </View>
      </View>

      {/* Buttons */}
      <View style={styles.buttonsContainer}>
        <TouchableOpacity
          style={[styles.bayarBtn, (!isFormValid || loading) && styles.bayarBtnDisabled]}
          onPress={handleBayar}
          disabled={!isFormValid || loading}>
          {loading ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <Text style={styles.bayarBtnText}>🐰 Pesan Sekarang</Text>
          )}
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.cancelBtn}
          onPress={() => {
            Alert.alert('Reset Keranjang?', 'Semua item akan dihapus.', [
              {text: 'Batal'},
              {text: 'Ya, Reset', style: 'destructive', onPress: clearCart},
            ]);
          }}>
          <Text style={styles.cancelBtnText}>🗑️ Reset Keranjang</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bgPink,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.bgPink,
    padding: 40,
  },
  emptyIcon: {fontSize: 60, marginBottom: 15},
  emptyTitle: {fontSize: 22, fontWeight: '700', color: COLORS.primary, marginBottom: 10},
  emptySubtitle: {fontSize: 14, color: COLORS.textMuted, textAlign: 'center', marginBottom: 25},
  goMenuBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: SIZES.borderRadiusRound,
    elevation: 3,
  },
  goMenuBtnText: {color: COLORS.white, fontWeight: '700', fontSize: 16},
  section: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.borderRadiusLarge,
    padding: 20,
    margin: 15,
    marginBottom: 5,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.primary,
    marginBottom: 12,
  },
  itemCount: {fontSize: 14, color: COLORS.textMedium},
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: COLORS.primary,
    padding: 10,
    borderRadius: SIZES.borderRadiusSmall,
    marginBottom: 5,
  },
  tableHeaderText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.yellowLight,
    alignItems: 'center',
  },
  productName: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },
  priceCol: {fontSize: 12, color: COLORS.green, fontWeight: '600', textAlign: 'center'},
  qtyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.yellowLight,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  qtyBtnText: {fontSize: 16, fontWeight: '700', color: COLORS.primary},
  qtyText: {
    fontSize: 14,
    fontWeight: '700',
    marginHorizontal: 6,
    color: COLORS.textDark,
  },
  subtotalCol: {fontSize: 12, color: COLORS.green, fontWeight: '600', textAlign: 'right'},
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textMedium,
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: SIZES.borderRadiusSmall,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: COLORS.yellowLight,
    fontSize: 15,
    color: COLORS.textDark,
  },
  kuponLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.kuponPurple,
    marginBottom: 8,
  },
  kuponRow: {
    flexDirection: 'row',
    gap: 10,
  },
  kuponInput: {
    flex: 1,
    borderWidth: 2,
    borderColor: COLORS.kuponPurple,
    borderRadius: SIZES.borderRadiusSmall,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: COLORS.kuponPurpleBg,
    fontSize: 15,
    color: COLORS.kuponPurple,
  },
  kuponBtn: {
    backgroundColor: COLORS.kuponPurple,
    paddingHorizontal: 20,
    borderRadius: SIZES.borderRadiusSmall,
    justifyContent: 'center',
    elevation: 2,
  },
  kuponBtnText: {color: COLORS.white, fontWeight: '700', fontSize: 14},
  kuponMsg: {marginTop: 8, fontWeight: '600', fontSize: 13},
  summarySection: {
    backgroundColor: '#f8f9ff',
    borderRadius: SIZES.borderRadiusSmall,
    padding: 20,
    margin: 15,
    marginTop: 10,
    borderWidth: 2,
    borderColor: '#4a90e2',
    borderStyle: 'dashed',
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#4a90e2',
    marginBottom: 15,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  summaryLabel: {fontSize: 14, color: COLORS.textLight},
  summaryValue: {fontSize: 14, fontWeight: '600', color: COLORS.textMedium},
  totalRow: {
    borderBottomWidth: 0,
    marginTop: 5,
    paddingTop: 12,
    borderTopWidth: 2,
    borderTopColor: '#4a90e2',
  },
  totalLabel: {fontSize: 16, fontWeight: '800', color: COLORS.primary},
  totalValue: {fontSize: 18, fontWeight: '800', color: COLORS.primary},
  buttonsContainer: {
    padding: 15,
    paddingBottom: 30,
    gap: 12,
  },
  bayarBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: SIZES.borderRadiusRound,
    alignItems: 'center',
    elevation: 5,
  },
  bayarBtnText: {color: COLORS.white, fontSize: 18, fontWeight: '700'},
  bayarBtnDisabled: {
    opacity: 0.6,
  },
  cancelBtn: {
    backgroundColor: COLORS.white,
    paddingVertical: 14,
    borderRadius: SIZES.borderRadiusRound,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.statusDibatalkan,
  },
  cancelBtnText: {color: COLORS.statusDibatalkan, fontSize: 15, fontWeight: '600'},
  paymentMethodContainer: {
    flexDirection: 'row',
    gap: 10,
  },
  paymentBtn: {
    flex: 1,
    paddingVertical: 12,
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: SIZES.borderRadiusSmall,
    backgroundColor: COLORS.yellowLight,
    alignItems: 'center',
  },
  paymentBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  paymentBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textMedium,
  },
  paymentBtnTextActive: {
    color: COLORS.white,
  },
});

export default TransaksiScreen;
