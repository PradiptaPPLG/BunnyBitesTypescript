import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native';
import {COLORS, SIZES} from '../../theme';
import {db} from '../../firebase';
import {Transaksi} from '../../types';

const STATUS_TABS = [
  {key: 'menunggu', label: '🟠 Menunggu', color: COLORS.statusMenunggu},
  {key: 'diproses', label: '🔥 Diproses', color: COLORS.statusDiproses},
  {key: 'selesai', label: '🟢 Selesai', color: COLORS.statusSelesai},
  {key: 'dibatalkan', label: '🔴 Dibatalkan', color: COLORS.statusDibatalkan},
];

const RiwayatScreen = ({navigation}: any) => {
  const [transactions, setTransactions] = useState<Transaksi[]>([]);
  const [activeStatus, setActiveStatus] = useState('menunggu');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const unsubscribe = db
      .collection('transaksi')
      .where('status', '==', activeStatus)
      .orderBy('tanggal', 'desc')
      .onSnapshot((snapshot: any) => {
        const data: Transaksi[] = [];
        snapshot.forEach((doc: any) => {
          data.push({id: doc.id, ...doc.data()} as Transaksi);
        });
        setTransactions(data);
        setLoading(false);
      }, () => {
        setLoading(false);
      });

    return () => unsubscribe();
  }, [activeStatus]);

  const formatRupiah = (num: number) =>
    'Rp ' + Math.round(num).toLocaleString('id-ID');

  const formatDate = (tanggal: any) => {
    if (!tanggal) return '-';
    const date = tanggal.toDate ? tanggal.toDate() : new Date(tanggal);
    return date.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'menunggu':
        return {bg: COLORS.statusMenungguBg, text: '#EF6C00', border: '#FFB74D'};
      case 'diproses':
        return {bg: COLORS.statusDiprosesBg, text: '#1565C0', border: '#64B5F6'};
      case 'selesai':
        return {bg: COLORS.statusSelesaiBg, text: '#2E7D32', border: '#81C784'};
      case 'dibatalkan':
        return {bg: COLORS.statusDibatalkanBg, text: '#C62828', border: '#E57373'};
      default:
        return {bg: '#EEE', text: '#333', border: '#CCC'};
    }
  };

  const handleSelesai = (id: string) => {
    Alert.alert('Selesaikan Transaksi?', 'Tandai transaksi ini Lunas dan Selesai?', [
      {text: 'Batal'},
      {text: 'Ya, Lunas', onPress: () => db.collection('transaksi').doc(id).update({status: 'selesai'})},
    ]);
  };

  const renderTransaction = ({item, index}: {item: Transaksi; index: number}) => {
    const statusStyle = getStatusStyle(item.status);
    return (
      <View style={styles.transactionCard}>
        <View style={styles.cardHeader}>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
            <Text style={styles.cardNumber}>#{index + 1}</Text>
            {item.no_meja && (
              <View style={styles.mejaBadge}>
                <Text style={styles.mejaText}>Meja {item.no_meja}</Text>
              </View>
            )}
          </View>
          <View
            style={[
              styles.statusBadge,
              {backgroundColor: statusStyle.bg, borderColor: statusStyle.border},
            ]}>
            <Text style={[styles.statusText, {color: statusStyle.text}]}>
              {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
            </Text>
          </View>
        </View>

        <View style={styles.cardBody}>
          <View style={styles.detailRow}>
            <Text style={styles.detailIcon}>👤</Text>
            <Text style={styles.detailLabel}>Pemesan:</Text>
            <Text style={styles.detailValue}>{item.nama_pemesan}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailIcon}>📅</Text>
            <Text style={styles.detailLabel}>Tanggal:</Text>
            <Text style={styles.detailValue}>{formatDate(item.tanggal)}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailIcon}>💰</Text>
            <Text style={styles.detailLabel}>Total:</Text>
            <Text style={[styles.detailValue, {color: COLORS.green, fontWeight: '700'}]}>
              {formatRupiah(item.total)}
            </Text>
          </View>
        </View>

        <View style={styles.actionRow}>
          <TouchableOpacity 
            style={styles.detailBtn} 
            onPress={() => navigation.navigate('DetailTransaksi', {transaksiId: item.id})}>
            <Text style={styles.detailBtnText}>👁️ Detail</Text>
          </TouchableOpacity>
          {(item.status === 'menunggu' || item.status === 'diproses') && (
            <TouchableOpacity 
              style={styles.lunasBtn} 
              onPress={() => handleSelesai(item.id)}>
              <Text style={styles.lunasBtnText}>✅ Lunas / Selesai</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>📜 Riwayat Transaksi</Text>

        <Text style={styles.filterTitle}>📊 Filter Status Transaksi</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterContainer}>
          {STATUS_TABS.map(tab => (
            <TouchableOpacity
              key={tab.key}
              style={[
                styles.filterBtn,
                activeStatus === tab.key && {backgroundColor: tab.color, borderColor: tab.color},
              ]}
              onPress={() => setActiveStatus(tab.key)}>
              <Text
                style={[
                  styles.filterBtnText,
                  activeStatus === tab.key && {color: COLORS.white},
                ]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Transaction List */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Memuat transaksi...</Text>
        </View>
      ) : transactions.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>📋</Text>
          <Text style={styles.emptyTitle}>Tidak Ada Transaksi</Text>
          <Text style={styles.emptySubtitle}>
            Belum ada transaksi dengan status "{activeStatus}"
          </Text>
        </View>
      ) : (
        <FlatList
          data={transactions}
          keyExtractor={item => item.id}
          renderItem={renderTransaction}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: COLORS.bgPink},
  header: {
    backgroundColor: COLORS.white,
    padding: 15,
    borderBottomWidth: 1.5,
    borderBottomColor: COLORS.border,
    elevation: 3,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.primary,
    textAlign: 'center',
    marginBottom: 15,
  },
  filterContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 5,
  },
  filterTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.primary,
    textAlign: 'center',
    marginBottom: 12,
  },
  filterBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: SIZES.borderRadiusRound,
    backgroundColor: COLORS.yellowLight,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  filterBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textMedium,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    color: COLORS.primary,
    fontSize: 16,
  },
  listContainer: {
    padding: 15,
    paddingBottom: 30,
  },
  transactionCard: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.borderRadiusLarge,
    padding: 18,
    marginBottom: 15,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    elevation: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.yellowLight,
  },
  cardNumber: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textMedium,
  },
  mejaBadge: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  mejaText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
  },
  statusBadge: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  cardBody: {gap: 6},
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  detailIcon: {fontSize: 14, marginRight: 8, width: 20},
  detailLabel: {fontSize: 13, color: COLORS.textMedium, fontWeight: '600', width: 80},
  detailValue: {flex: 1, fontSize: 13, color: COLORS.primary, fontWeight: '600', textAlign: 'right'},
  actionRow: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.yellowLight,
    flexDirection: 'row',
    gap: 8,
  },
  detailBtn: {
    flex: 1,
    backgroundColor: COLORS.yellowLight,
    paddingVertical: 10,
    borderRadius: SIZES.borderRadiusSmall,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  detailBtnText: {
    color: COLORS.textDark,
    fontSize: 13,
    fontWeight: '700',
  },
  lunasBtn: {
    flex: 1.5,
    backgroundColor: COLORS.statusSelesai,
    paddingVertical: 10,
    borderRadius: SIZES.borderRadiusSmall,
    alignItems: 'center',
    elevation: 2,
  },
  lunasBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyIcon: {fontSize: 60, marginBottom: 15},
  emptyTitle: {fontSize: 22, fontWeight: '700', color: COLORS.primary, marginBottom: 8},
  emptySubtitle: {fontSize: 14, color: COLORS.textMuted, textAlign: 'center'},
});

export default RiwayatScreen;
