import React, {useEffect, useState} from 'react';
import {View, Text, FlatList, TouchableOpacity, StyleSheet, Alert, ActivityIndicator} from 'react-native';
import {COLORS, SIZES} from '../../theme';
import {db} from '../../firebase';
import {Transaksi} from '../../types';

const KokiScreen = ({navigation}: any) => {
  const [orders, setOrders] = useState<Transaksi[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = db.collection('transaksi')
      .where('status', 'in', ['menunggu', 'diproses', 'dibatalkan'])
      .orderBy('tanggal', 'asc')
      .onSnapshot((snap: any) => {
        const data: Transaksi[] = [];
        snap.forEach((doc: any) => {
          const d = doc.data();
          // Dont show hidden_koki if it exists, though we won't set it anymore
          if (!d.hidden_koki) data.push({id: doc.id, ...d} as Transaksi);
        });
        setOrders(data);
        setLoading(false);
      }, () => setLoading(false));
    return () => unsub();
  }, []);

  const fmt = (n: number) => 'Rp ' + Math.round(n).toLocaleString('id-ID');
  const fmtDate = (t: any) => {
    if (!t) return '-';
    const d = t.toDate ? t.toDate() : new Date(t);
    return d.toLocaleDateString('id-ID', {day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'});
  };

  const getMinutes = (t: any) => {
    if (!t) return 0;
    const d = t.toDate ? t.toDate() : new Date(t);
    return Math.floor((Date.now() - d.getTime()) / 60000);
  };

  const handleProses = (id: string, currentStatus: string) => {
    if (currentStatus === 'menunggu') {
      Alert.alert('Proses Pesanan?', 'Tandai pesanan ini mulai dimasak/diproses?', [
        {text: 'Batal'},
        {
          text: 'Ya, Masak', 
          onPress: () => {
            db.collection('transaksi').doc(id)
              .update({status: 'diproses'})
              .then(() => console.log('Sukses update ke diproses'))
              .catch(e => Alert.alert('Gagal Update', e.message));
          }
        },
      ]);
    } else if (currentStatus === 'diproses') {
      Alert.alert('Pesanan Selesai?', 'Pesanan sudah siap saji dan siap diambil?', [
        {text: 'Batal'},
        {
          text: 'Ya, Selesai', 
          onPress: () => {
            db.collection('transaksi').doc(id)
              .update({status: 'selesai'})
              .then(() => console.log('Sukses update ke selesai'))
              .catch(e => Alert.alert('Gagal Update', e.message));
          }
        },
      ]);
    }
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Yakin?', [
      {text: 'Batal'},
      {text: 'Logout', style: 'destructive', onPress: () => navigation.reset({index: 0, routes: [{name: 'Login'}]})},
    ]);
  };

  const renderOrder = ({item, index}: {item: Transaksi; index: number}) => {
    const mins = getMinutes(item.tanggal);
    const urgent = mins > 10;
    return (
      <View style={[s.card, urgent && s.cardUrgent]}>
        {urgent && (
          <View style={s.timeIndicator}>
            <Text style={s.timeText}>⏰ {mins} menit</Text>
          </View>
        )}
        <View style={s.cardHeader}>
          <View style={s.orderNum}>
            <Text style={{fontSize: 20}}>{index < 3 ? '🔥' : '📝'}</Text>
            <Text style={s.orderId}>Pesanan <Text style={{color: COLORS.primary}}>#{item.id.slice(-4)}</Text></Text>
            {item.no_meja && (
              <View style={s.mejaBadge}>
                <Text style={s.mejaText}>Meja {item.no_meja}</Text>
              </View>
            )}
          </View>
        </View>
        <View style={s.details}>
          {[
            {icon: '👤', label: 'Pemesan:', value: item.nama_pemesan},
            {icon: '📅', label: 'Tanggal:', value: fmtDate(item.tanggal)},
            {icon: '💰', label: 'Total:', value: fmt(item.total)},
          ].map((r, i) => (
            <View key={i} style={s.detailRow}>
              <Text style={s.detailIcon}>{r.icon}</Text>
              <Text style={s.detailLabel}>{r.label}</Text>
              <Text style={s.detailValue}>{r.value}</Text>
            </View>
          ))}
        </View>
        <View style={s.statusContainer}>
          <View style={[s.statusBadge, item.status === 'menunggu' ? s.statusMenunggu : item.status === 'diproses' ? s.statusDiproses : s.statusBatal]}>
            <Text style={s.statusText}>
              {item.status === 'menunggu' ? '⏳ MENUNGGU' : item.status === 'diproses' ? '🔥 DIPROSES' : '❌ DIBATALKAN'}
            </Text>
          </View>
        </View>
        <View style={s.actionRow}>
          <TouchableOpacity style={[s.detailBtn, {flex: 1}]} onPress={() => navigation.navigate('DetailTransaksi', {transaksiId: item.id})}>
            <Text style={s.detailBtnText}>👁️ Detail</Text>
          </TouchableOpacity>
          {item.status === 'menunggu' && (
            <TouchableOpacity style={s.prosesBtn} onPress={() => handleProses(item.id, item.status)}>
              <Text style={s.prosesBtnText}>👨‍🍳 Proses</Text>
            </TouchableOpacity>
          )}
          {item.status === 'diproses' && (
            <TouchableOpacity style={s.selesaiBtn} onPress={() => handleProses(item.id, item.status)}>
              <Text style={s.prosesBtnText}>✅ Siap Saji</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  if (loading) return <View style={s.center}><ActivityIndicator size="large" color={COLORS.primary} /></View>;

  return (
    <View style={s.container}>
      <FlatList
        data={orders}
        keyExtractor={i => i.id}
        renderItem={renderOrder}
        contentContainerStyle={{padding: 15, paddingBottom: 80}}
        ListEmptyComponent={
          <View style={s.empty}>
            <Text style={{fontSize: 60}}>🎉</Text>
            <Text style={s.emptyTitle}>Tidak Ada Pesanan</Text>
            <Text style={s.emptySubtitle}>Antrian kosong saat ini!</Text>
          </View>
        }
      />
      <TouchableOpacity style={s.logoutFab} onPress={handleLogout}>
        <Text style={s.logoutText}>🚪 Logout</Text>
      </TouchableOpacity>
    </View>
  );
};

const s = StyleSheet.create({
  container: {flex: 1, backgroundColor: COLORS.bgPink},
  center: {flex: 1, justifyContent: 'center', alignItems: 'center'},
  card: {backgroundColor: '#fff', borderRadius: 20, padding: 20, marginBottom: 15, borderWidth: 2, borderColor: COLORS.border, elevation: 4},
  cardUrgent: {borderColor: '#FF6B6B', backgroundColor: COLORS.cardUrgent || '#FFFACD'},
  timeIndicator: {position: 'absolute', top: 12, right: 12, backgroundColor: '#fff9', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 15, borderWidth: 1, borderColor: COLORS.border},
  timeText: {fontSize: 11, fontWeight: '600', color: COLORS.green},
  cardHeader: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15, paddingBottom: 12, borderBottomWidth: 2, borderStyle: 'dashed', borderBottomColor: COLORS.border},
  orderNum: {flexDirection: 'row', alignItems: 'center', gap: 8},
  orderId: {fontSize: 15, fontWeight: '700', color: COLORS.textMedium},
  mejaBadge: {backgroundColor: COLORS.primary, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12},
  mejaText: {color: '#fff', fontWeight: '800', fontSize: 13},
  details: {gap: 8, marginBottom: 15},
  detailRow: {flexDirection: 'row', alignItems: 'center', padding: 8, backgroundColor: COLORS.yellowLight, borderRadius: 10, borderWidth: 1, borderColor: COLORS.border},
  detailIcon: {fontSize: 14, marginRight: 8},
  detailLabel: {fontSize: 13, fontWeight: '600', color: COLORS.textMedium, width: 80},
  detailValue: {flex: 1, fontSize: 13, fontWeight: '600', color: COLORS.primary, textAlign: 'right'},
  statusContainer: {alignItems: 'center', marginBottom: 15},
  statusBadge: {paddingHorizontal: 20, paddingVertical: 8, borderRadius: 25},
  statusMenunggu: {backgroundColor: '#FFA726'},
  statusDiproses: {backgroundColor: '#42A5F5'},
  statusBatal: {backgroundColor: '#EF5350'},
  statusText: {color: '#fff', fontWeight: '700', fontSize: 13, letterSpacing: 1},
  actionRow: {flexDirection: 'row', gap: 10},
  detailBtn: {backgroundColor: COLORS.yellowLight, borderWidth: 1, borderColor: COLORS.border, paddingVertical: 12, borderRadius: 15, alignItems: 'center'},
  detailBtnText: {color: COLORS.textDark, fontWeight: '700', fontSize: 14},
  prosesBtn: {flex: 1.5, backgroundColor: '#FFA726', paddingVertical: 12, borderRadius: 15, alignItems: 'center', elevation: 2},
  selesaiBtn: {flex: 1.5, backgroundColor: COLORS.green, paddingVertical: 12, borderRadius: 15, alignItems: 'center', elevation: 2},
  prosesBtnText: {color: '#fff', fontWeight: '700', fontSize: 14},
  empty: {alignItems: 'center', padding: 60},
  emptyTitle: {fontSize: 22, fontWeight: '700', color: COLORS.primary, marginTop: 15},
  emptySubtitle: {fontSize: 14, color: COLORS.textMuted, marginTop: 8},
  logoutFab: {position: 'absolute', bottom: 20, right: 20, backgroundColor: '#EF5350', paddingVertical: 12, paddingHorizontal: 24, borderRadius: 30, elevation: 6},
  logoutText: {color: '#fff', fontWeight: '700', fontSize: 14},
});

export default KokiScreen;
