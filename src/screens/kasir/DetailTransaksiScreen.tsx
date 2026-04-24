import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
} from 'react-native';
import {COLORS, SIZES} from '../../theme';
import {db} from '../../firebase';
import {Transaksi} from '../../types';

const DetailTransaksiScreen = ({route, navigation}: any) => {
  const {transaksiId} = route.params;
  const [transaksi, setTransaksi] = useState<Transaksi | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = db
      .collection('transaksi')
      .doc(transaksiId)
      .onSnapshot((doc: any) => {
        if (doc.exists) {
          setTransaksi({id: doc.id, ...doc.data()} as Transaksi);
        }
        setLoading(false);
      });

    return () => unsubscribe();
  }, [transaksiId]);

  const formatRupiah = (num: number) =>
    'Rp ' + Math.round(num).toLocaleString('id-ID');

  const formatDate = (tanggal: any) => {
    if (!tanggal) return '-';
    const date = tanggal.toDate ? tanggal.toDate() : new Date(tanggal);
    return date.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleUpdateStatus = async (newStatus: string) => {
    Alert.alert(
      'Ubah Status',
      `Ubah status menjadi "${newStatus}"?`,
      [
        {text: 'Batal'},
        {
          text: 'Ya',
          onPress: async () => {
            try {
              await db.collection('transaksi').doc(transaksiId).update({
                status: newStatus,
              });
              Alert.alert('✅ Berhasil', `Status diubah ke ${newStatus}`);
            } catch (err: any) {
              Alert.alert('Error', err.message);
            }
          },
        },
      ],
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (!transaksi) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorText}>Transaksi tidak ditemukan</Text>
      </View>
    );
  }

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'menunggu':
        return {bg: COLORS.statusMenungguBg, text: '#EF6C00'};
      case 'diproses':
        return {bg: COLORS.statusDiprosesBg, text: '#1565C0'};
      case 'selesai':
        return {bg: COLORS.statusSelesaiBg, text: '#2E7D32'};
      case 'dibatalkan':
        return {bg: COLORS.statusDibatalkanBg, text: '#C62828'};
      default:
        return {bg: '#EEE', text: '#333'};
    }
  };

  const statusStyle = getStatusStyle(transaksi.status);

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header Card */}
      <View style={styles.headerCard}>
        <Text style={styles.headerTitle}>📋 Detail Transaksi</Text>
        <View
          style={[styles.statusBadgeLarge, {backgroundColor: statusStyle.bg}]}>
          <Text style={[styles.statusTextLarge, {color: statusStyle.text}]}>
            {transaksi.status.toUpperCase()}
          </Text>
        </View>
      </View>

      {/* Info Card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>📝 Informasi Pesanan</Text>
        {transaksi.no_meja && (
          <View style={styles.infoRow}>
            <Text style={styles.infoIcon}>🪑</Text>
            <Text style={styles.infoLabel}>Nomor Meja</Text>
            <Text style={styles.infoValue}>{transaksi.no_meja}</Text>
          </View>
        )}
        <View style={styles.infoRow}>
          <Text style={styles.infoIcon}>👤</Text>
          <Text style={styles.infoLabel}>Nama Pemesan</Text>
          <Text style={styles.infoValue}>{transaksi.nama_pemesan}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoIcon}>📅</Text>
          <Text style={styles.infoLabel}>Tanggal</Text>
          <Text style={styles.infoValue}>{formatDate(transaksi.tanggal)}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoIcon}>💰</Text>
          <Text style={styles.infoLabel}>Total</Text>
          <Text style={[styles.infoValue, {color: COLORS.green}]}>
            {formatRupiah(transaksi.total)}
          </Text>
        </View>
        {transaksi.diskon > 0 && (
          <View style={styles.infoRow}>
            <Text style={styles.infoIcon}>🎫</Text>
            <Text style={styles.infoLabel}>Diskon</Text>
            <Text style={[styles.infoValue, {color: COLORS.kuponPurple}]}>
              - {formatRupiah(transaksi.diskon)}
            </Text>
          </View>
        )}
      </View>

      {/* Items Card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>🛒 Item Pesanan</Text>
        <View style={styles.itemsHeader}>
          <Text style={[styles.itemsHeaderText, {flex: 2}]}>Produk</Text>
          <Text style={[styles.itemsHeaderText, {flex: 1}]}>Harga</Text>
          <Text style={[styles.itemsHeaderText, {flex: 0.5}]}>Qty</Text>
          <Text style={[styles.itemsHeaderText, {flex: 1}]}>Subtotal</Text>
        </View>
        {(transaksi.items || []).map((item, index) => (
          <View key={index} style={styles.itemRow}>
            <Text style={[styles.itemName, {flex: 2}]} numberOfLines={1}>
              {item.nama_produk}
            </Text>
            <Text style={[styles.itemPrice, {flex: 1}]}>
              {formatRupiah(item.harga)}
            </Text>
            <Text style={[styles.itemQty, {flex: 0.5}]}>{item.qty}x</Text>
            <Text style={[styles.itemSubtotal, {flex: 1}]}>
              {formatRupiah(item.subtotal)}
            </Text>
          </View>
        ))}
      </View>

      {/* Action Buttons */}
      {(transaksi.status === 'menunggu' || transaksi.status === 'diproses') && (
        <View style={styles.actionContainer}>
          <TouchableOpacity
            style={styles.selesaiBtn}
            onPress={() => handleUpdateStatus('selesai')}>
            <Text style={styles.selesaiBtnText}>✅ Selesaikan Pesanan</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.batalBtn}
            onPress={() => handleUpdateStatus('dibatalkan')}>
            <Text style={styles.batalBtnText}>❌ Batalkan Pesanan</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={{height: 30}} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: COLORS.bgPink},
  loadingContainer: {flex: 1, justifyContent: 'center', alignItems: 'center'},
  errorText: {fontSize: 16, color: COLORS.error},
  headerCard: {
    backgroundColor: COLORS.white,
    margin: 15,
    padding: 20,
    borderRadius: SIZES.borderRadiusLarge,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
    elevation: 4,
  },
  headerTitle: {fontSize: 20, fontWeight: '700', color: COLORS.primary, marginBottom: 12},
  statusBadgeLarge: {
    paddingHorizontal: 25,
    paddingVertical: 10,
    borderRadius: 25,
  },
  statusTextLarge: {fontSize: 14, fontWeight: '800', letterSpacing: 1},
  card: {
    backgroundColor: COLORS.white,
    margin: 15,
    marginTop: 5,
    padding: 20,
    borderRadius: SIZES.borderRadiusLarge,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
    marginBottom: 15,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 10,
    backgroundColor: COLORS.yellowLight,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
  },
  infoIcon: {fontSize: 16, marginRight: 10},
  infoLabel: {fontSize: 13, fontWeight: '600', color: COLORS.textMedium, width: 110},
  infoValue: {flex: 1, fontSize: 13, fontWeight: '600', color: COLORS.primary, textAlign: 'right'},
  itemsHeader: {
    flexDirection: 'row',
    backgroundColor: COLORS.primary,
    padding: 10,
    borderRadius: SIZES.borderRadiusSmall,
    marginBottom: 5,
  },
  itemsHeaderText: {color: COLORS.white, fontSize: 11, fontWeight: '600', textAlign: 'center'},
  itemRow: {
    flexDirection: 'row',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.yellowLight,
    alignItems: 'center',
  },
  itemName: {fontSize: 13, fontWeight: '600', color: COLORS.primary},
  itemPrice: {fontSize: 12, color: COLORS.textMedium, textAlign: 'center'},
  itemQty: {fontSize: 13, fontWeight: '700', color: COLORS.textDark, textAlign: 'center'},
  itemSubtotal: {fontSize: 12, fontWeight: '600', color: COLORS.green, textAlign: 'right'},
  actionContainer: {
    padding: 15,
    gap: 12,
  },
  selesaiBtn: {
    backgroundColor: COLORS.statusSelesai,
    paddingVertical: 14,
    borderRadius: SIZES.borderRadiusRound,
    alignItems: 'center',
    elevation: 3,
  },
  selesaiBtnText: {color: COLORS.white, fontSize: 16, fontWeight: '700'},
  batalBtn: {
    backgroundColor: COLORS.white,
    paddingVertical: 14,
    borderRadius: SIZES.borderRadiusRound,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.statusDibatalkan,
  },
  batalBtnText: {color: COLORS.statusDibatalkan, fontSize: 15, fontWeight: '600'},
});

export default DetailTransaksiScreen;
