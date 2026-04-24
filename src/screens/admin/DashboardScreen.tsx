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

const DashboardScreen = ({navigation}: any) => {
  const [stats, setStats] = useState({
    totalTransaksi: 0,
    pendapatan: 0,
    produkAktif: 0,
    transaksiMenunggu: 0,
    kuponAktif: 0,
  });
  const [recentTransactions, setRecentTransactions] = useState<Transaksi[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      // Total transaksi & Pendapatan (akumulasi semua pesanan yang belum/sudah dibayar, kecuali dibatalkan)
      const transaksiSnap = await db.collection('transaksi').get();
      const totalTransaksi = transaksiSnap.size;
      let pendapatan = 0;
      transaksiSnap.forEach(doc => {
        const data = doc.data();
        if (data.status !== 'dibatalkan') {
          pendapatan += data.total || 0;
        }
      });

      // Produk aktif
      const produkSnap = await db
        .collection('produk')
        .where('status', '==', 'aktif')
        .get();

      // Transaksi menunggu
      const menungguSnap = await db
        .collection('transaksi')
        .where('status', '==', 'menunggu')
        .get();

      // Kupon aktif
      const kuponSnap = await db
        .collection('kupon')
        .where('status', '==', 'aktif')
        .get();

      setStats({
        totalTransaksi,
        pendapatan,
        produkAktif: produkSnap.size,
        transaksiMenunggu: menungguSnap.size,
        kuponAktif: kuponSnap.size,
      });

      // Recent transactions
      const recentSnap = await db
        .collection('transaksi')
        .orderBy('tanggal', 'desc')
        .limit(5)
        .get();
      const recent: Transaksi[] = [];
      recentSnap.forEach(doc => {
        recent.push({id: doc.id, ...doc.data()} as Transaksi);
      });
      setRecentTransactions(recent);
    } catch (err: any) {
      console.log('Dashboard error:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatRupiah = (num: number) =>
    'Rp ' + Math.round(num).toLocaleString('id-ID');

  const formatDate = (tanggal: any) => {
    if (!tanggal) return '-';
    const date = tanggal.toDate ? tanggal.toDate() : new Date(tanggal);
    return date.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Yakin mau logout?', [
      {text: 'Batal'},
      {
        text: 'Logout',
        style: 'destructive',
        onPress: () => navigation.reset({index: 0, routes: [{name: 'Login'}]}),
      },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4361EE" />
        <Text style={{marginTop: 12, color: '#4361EE'}}>Memuat dashboard...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Welcome */}
      <View style={styles.welcomeCard}>
        <Text style={styles.welcomeTitle}>👋 Selamat Datang, Admin!</Text>
        <Text style={styles.welcomeDate}>
          {new Date().toLocaleDateString('id-ID', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })}
        </Text>
      </View>

      {/* Stat Cards */}
      <View style={styles.statsGrid}>
        <View style={[styles.statCard, {borderTopColor: '#4361EE'}]}>
          <Text style={styles.statIcon}>📊</Text>
          <Text style={styles.statValue}>{stats.totalTransaksi}</Text>
          <Text style={styles.statLabel}>TOTAL TRANSAKSI</Text>
        </View>
        <View style={[styles.statCard, {borderTopColor: '#4CC9F0'}]}>
          <Text style={styles.statIcon}>💰</Text>
          <Text style={styles.statValue}>{formatRupiah(stats.pendapatan)}</Text>
          <Text style={styles.statLabel}>PENDAPATAN</Text>
        </View>
        <View style={[styles.statCard, {borderTopColor: '#7209B7'}]}>
          <Text style={styles.statIcon}>📦</Text>
          <Text style={styles.statValue}>{stats.produkAktif}</Text>
          <Text style={styles.statLabel}>PRODUK AKTIF</Text>
        </View>
        <View style={[styles.statCard, {borderTopColor: '#F72585'}]}>
          <Text style={styles.statIcon}>⏳</Text>
          <Text style={styles.statValue}>{stats.transaksiMenunggu}</Text>
          <Text style={styles.statLabel}>MENUNGGU</Text>
        </View>
      </View>

      {/* Recent Transactions */}
      <View style={styles.recentCard}>
        <Text style={styles.recentTitle}>📋 Transaksi Terbaru</Text>
        {recentTransactions.length === 0 ? (
          <Text style={styles.emptyText}>Belum ada transaksi</Text>
        ) : (
          recentTransactions.map((trx, i) => (
            <View key={trx.id} style={styles.recentRow}>
              <View style={{flex: 1}}>
                <Text style={styles.recentName}>{trx.nama_pemesan}</Text>
                <Text style={styles.recentDate}>{formatDate(trx.tanggal)}</Text>
              </View>
              <Text style={styles.recentTotal}>{formatRupiah(trx.total)}</Text>
              <View
                style={[
                  styles.recentBadge,
                  {
                    backgroundColor:
                      trx.status === 'selesai'
                        ? COLORS.statusSelesaiBg
                        : trx.status === 'menunggu'
                        ? COLORS.statusMenungguBg
                        : COLORS.statusDibatalkanBg,
                  },
                ]}>
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: '700',
                    color:
                      trx.status === 'selesai'
                        ? '#2E7D32'
                        : trx.status === 'menunggu'
                        ? '#EF6C00'
                        : '#C62828',
                  }}>
                  {trx.status.toUpperCase()}
                </Text>
              </View>
            </View>
          ))
        )}
      </View>

      {/* Logout */}
      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Text style={styles.logoutBtnText}>🚪 Logout</Text>
      </TouchableOpacity>

      <View style={{height: 30}} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#F5F7FB'},
  loadingContainer: {flex: 1, justifyContent: 'center', alignItems: 'center'},
  welcomeCard: {
    backgroundColor: '#4361EE',
    margin: 15,
    padding: 25,
    borderRadius: 15,
    elevation: 5,
  },
  welcomeTitle: {fontSize: 22, fontWeight: '700', color: COLORS.white},
  welcomeDate: {fontSize: 14, color: 'rgba(255,255,255,0.8)', marginTop: 5},
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 10,
    gap: 0,
  },
  statCard: {
    width: '46%',
    backgroundColor: COLORS.white,
    borderRadius: 15,
    padding: 20,
    margin: '2%',
    borderTopWidth: 4,
    elevation: 4,
    alignItems: 'center',
  },
  statIcon: {fontSize: 30, marginBottom: 8},
  statValue: {fontSize: 20, fontWeight: '800', color: '#333', textAlign: 'center'},
  statLabel: {fontSize: 10, fontWeight: '600', color: '#666', letterSpacing: 1, marginTop: 5},
  recentCard: {
    backgroundColor: COLORS.white,
    margin: 15,
    padding: 20,
    borderRadius: 15,
    elevation: 4,
  },
  recentTitle: {fontSize: 16, fontWeight: '700', color: '#333', marginBottom: 15},
  emptyText: {fontSize: 14, color: COLORS.textMuted, textAlign: 'center', padding: 20},
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    gap: 8,
  },
  recentName: {fontSize: 14, fontWeight: '600', color: '#333'},
  recentDate: {fontSize: 12, color: COLORS.textMuted, marginTop: 2},
  recentTotal: {fontSize: 13, fontWeight: '700', color: '#4CC9F0'},
  recentBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  logoutBtn: {
    margin: 15,
    backgroundColor: '#EF5350',
    paddingVertical: 14,
    borderRadius: SIZES.borderRadiusRound,
    alignItems: 'center',
    elevation: 3,
  },
  logoutBtnText: {color: COLORS.white, fontSize: 16, fontWeight: '700'},
});

export default DashboardScreen;
