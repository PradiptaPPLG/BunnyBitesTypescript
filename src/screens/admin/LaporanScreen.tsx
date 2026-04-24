import React, {useEffect, useState} from 'react';
import {View, Text, ScrollView, StyleSheet, ActivityIndicator} from 'react-native';
import {COLORS} from '../../theme';
import {db} from '../../firebase';

const LaporanScreen = () => {
  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState({
    totalTransaksi: 0, totalSelesai: 0, totalDibatalkan: 0, totalMenunggu: 0,
    pendapatan: 0, totalDiskon: 0, rataRata: 0,
  });

  useEffect(() => { loadReport(); }, []);

  const loadReport = async () => {
    try {
      const snap = await db.collection('transaksi').get();
      let selesai = 0, batal = 0, tunggu = 0, pendapatan = 0, diskon = 0;
      snap.forEach(doc => {
        const d = doc.data();
        if (d.status === 'selesai') { selesai++; pendapatan += d.total || 0; diskon += d.diskon || 0; }
        else if (d.status === 'dibatalkan') batal++;
        else if (d.status === 'menunggu') tunggu++;
      });
      setReport({
        totalTransaksi: snap.size, totalSelesai: selesai, totalDibatalkan: batal,
        totalMenunggu: tunggu, pendapatan, totalDiskon: diskon,
        rataRata: selesai > 0 ? pendapatan / selesai : 0,
      });
    } catch (e) { console.log(e); }
    finally { setLoading(false); }
  };

  const fmt = (n: number) => 'Rp ' + Math.round(n).toLocaleString('id-ID');

  if (loading) return <View style={s.center}><ActivityIndicator size="large" color="#4361EE" /></View>;

  return (
    <ScrollView style={s.container}>
      <View style={s.header}><Text style={s.headerTitle}>📈 Laporan Keuangan</Text></View>
      {[
        {label: '💰 Pendapatan', val: fmt(report.pendapatan), color: '#4CC9F0'},
        {label: '🎫 Total Diskon', val: fmt(report.totalDiskon), color: '#9C27B0'},
        {label: '💵 Bersih', val: fmt(report.pendapatan - report.totalDiskon), color: COLORS.green},
        {label: '📊 Rata-rata', val: fmt(report.rataRata), color: '#F075AE'},
      ].map((c, i) => (
        <View key={i} style={[s.card, {borderLeftColor: c.color}]}>
          <Text style={s.cardLabel}>{c.label}</Text>
          <Text style={[s.cardValue, {color: c.color}]}>{c.val}</Text>
        </View>
      ))}
      <View style={s.statsCard}>
        <Text style={s.statsTitle}>📋 Status Transaksi</Text>
        <View style={s.statsRow}>
          {[
            {v: report.totalTransaksi, l: 'Total', c: '#4361EE'},
            {v: report.totalSelesai, l: 'Selesai', c: COLORS.statusSelesai},
            {v: report.totalMenunggu, l: 'Menunggu', c: COLORS.statusMenunggu},
            {v: report.totalDibatalkan, l: 'Batal', c: COLORS.statusDibatalkan},
          ].map((st, i) => (
            <View key={i} style={s.statItem}>
              <Text style={[s.statVal, {color: st.c}]}>{st.v}</Text>
              <Text style={s.statLbl}>{st.l}</Text>
            </View>
          ))}
        </View>
      </View>
      <View style={{height: 30}} />
    </ScrollView>
  );
};

const s = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#F5F7FB'},
  center: {flex: 1, justifyContent: 'center', alignItems: 'center'},
  header: {backgroundColor: '#4361EE', margin: 15, padding: 25, borderRadius: 15, elevation: 5},
  headerTitle: {fontSize: 22, fontWeight: '700', color: '#fff'},
  card: {backgroundColor: '#fff', marginHorizontal: 15, marginBottom: 12, padding: 20, borderRadius: 15, borderLeftWidth: 4, elevation: 3},
  cardLabel: {fontSize: 14, color: '#666', fontWeight: '600', marginBottom: 8},
  cardValue: {fontSize: 24, fontWeight: '800'},
  statsCard: {backgroundColor: '#fff', margin: 15, padding: 20, borderRadius: 15, elevation: 3},
  statsTitle: {fontSize: 16, fontWeight: '700', color: '#333', marginBottom: 15},
  statsRow: {flexDirection: 'row', justifyContent: 'space-around'},
  statItem: {alignItems: 'center'},
  statVal: {fontSize: 24, fontWeight: '800'},
  statLbl: {fontSize: 11, color: '#666', marginTop: 4, fontWeight: '600'},
});

export default LaporanScreen;
