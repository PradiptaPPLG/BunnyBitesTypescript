import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Alert,
  Modal,
  ActivityIndicator,
} from 'react-native';
import {COLORS, SIZES} from '../../theme';
import {db} from '../../firebase';
import {Kupon} from '../../types';

const KuponScreen = () => {
  const [kuponList, setKuponList] = useState<Kupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [form, setForm] = useState({kode_kupon: '', diskon_persen: '', deskripsi: ''});

  useEffect(() => {
    const unsubscribe = db.collection('kupon').onSnapshot(snapshot => {
      const data: Kupon[] = [];
      snapshot.forEach(doc => data.push({id: doc.id, ...doc.data()} as Kupon));
      setKuponList(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleAdd = async () => {
    if (!form.kode_kupon.trim() || !form.diskon_persen) {
      Alert.alert('Oops!', 'Kode dan diskon harus diisi!');
      return;
    }
    try {
      await db.collection('kupon').add({
        kode_kupon: form.kode_kupon.toUpperCase(),
        diskon_persen: parseInt(form.diskon_persen, 10),
        deskripsi: form.deskripsi,
        status: 'aktif',
        tanggal_mulai: new Date(),
        tanggal_kadaluarsa: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), // 90 days
        digunakan_oleh: null,
        id_transaksi: null,
      });
      setModalVisible(false);
      setForm({kode_kupon: '', diskon_persen: '', deskripsi: ''});
      Alert.alert('✅ Berhasil', 'Kupon berhasil ditambahkan!');
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  const handleToggle = async (kupon: Kupon) => {
    const newStatus = kupon.status === 'aktif' ? 'nonaktif' : 'aktif';
    await db.collection('kupon').doc(kupon.id).update({status: newStatus});
  };

  const handleDelete = (kupon: Kupon) => {
    Alert.alert('Hapus Kupon', `Hapus kupon "${kupon.kode_kupon}"?`, [
      {text: 'Batal'},
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: () => db.collection('kupon').doc(kupon.id).delete(),
      },
    ]);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'aktif': return {bg: '#d4edda', text: '#155724'};
      case 'terpakai': return {bg: '#cce5ff', text: '#004085'};
      case 'nonaktif': return {bg: '#f8d7da', text: '#721c24'};
      default: return {bg: '#eee', text: '#333'};
    }
  };

  const renderKupon = ({item}: {item: Kupon}) => {
    const sc = getStatusColor(item.status);
    return (
      <View style={styles.kuponCard}>
        <View style={styles.kuponHeader}>
          <Text style={styles.kuponCode}>🎫 {item.kode_kupon}</Text>
          <View style={[styles.statusBadge, {backgroundColor: sc.bg}]}>
            <Text style={[styles.statusText, {color: sc.text}]}>
              {item.status.toUpperCase()}
            </Text>
          </View>
        </View>
        <Text style={styles.kuponDiskon}>Diskon: {item.diskon_persen}%</Text>
        {item.deskripsi ? (
          <Text style={styles.kuponDesc}>{item.deskripsi}</Text>
        ) : null}
        <View style={styles.kuponActions}>
          <TouchableOpacity
            style={styles.toggleBtn}
            onPress={() => handleToggle(item)}>
            <Text style={styles.toggleText}>🔄 Toggle</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.deleteBtn}
            onPress={() => handleDelete(item)}>
            <Text style={styles.deleteText}>🗑️ Hapus</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.kuponPurple} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={kuponList}
        keyExtractor={item => item.id}
        renderItem={renderKupon}
        contentContainerStyle={{padding: 15, paddingBottom: 80}}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={{fontSize: 50}}>🎫</Text>
            <Text style={styles.emptyTitle}>Belum ada kupon</Text>
          </View>
        }
      />

      {/* Add FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => setModalVisible(true)}>
        <Text style={styles.fabText}>+ Tambah Kupon</Text>
      </TouchableOpacity>

      {/* Add Modal */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>🎫 Tambah Kupon Baru</Text>

            <Text style={styles.modalLabel}>Kode Kupon</Text>
            <TextInput
              style={styles.modalInput}
              value={form.kode_kupon}
              onChangeText={v => setForm({...form, kode_kupon: v})}
              placeholder="Contoh: HEMAT20"
              autoCapitalize="characters"
            />

            <Text style={styles.modalLabel}>Diskon (%)</Text>
            <TextInput
              style={styles.modalInput}
              value={form.diskon_persen}
              onChangeText={v => setForm({...form, diskon_persen: v})}
              placeholder="Contoh: 20"
              keyboardType="numeric"
            />

            <Text style={styles.modalLabel}>Deskripsi</Text>
            <TextInput
              style={[styles.modalInput, {height: 60}]}
              value={form.deskripsi}
              onChangeText={v => setForm({...form, deskripsi: v})}
              placeholder="Deskripsi kupon..."
              multiline
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setModalVisible(false)}>
                <Text style={{color: '#666', fontWeight: '600'}}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleAdd}>
                <Text style={{color: COLORS.white, fontWeight: '700'}}>💾 Simpan</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#F5F7FB'},
  loadingContainer: {flex: 1, justifyContent: 'center', alignItems: 'center'},
  kuponCard: {
    backgroundColor: COLORS.white,
    borderRadius: 15,
    padding: 18,
    marginBottom: 12,
    elevation: 3,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.kuponPurple,
  },
  kuponHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  kuponCode: {fontSize: 16, fontWeight: '700', color: COLORS.kuponPurple},
  statusBadge: {paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10},
  statusText: {fontSize: 10, fontWeight: '700'},
  kuponDiskon: {fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 4},
  kuponDesc: {fontSize: 12, color: '#666'},
  kuponActions: {flexDirection: 'row', gap: 10, marginTop: 12},
  toggleBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#DDD',
    alignItems: 'center',
  },
  toggleText: {fontSize: 12, fontWeight: '600', color: '#555'},
  deleteBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.statusDibatalkan,
    alignItems: 'center',
  },
  deleteText: {fontSize: 12, fontWeight: '600', color: COLORS.statusDibatalkan},
  emptyState: {alignItems: 'center', padding: 50},
  emptyTitle: {fontSize: 18, fontWeight: '600', color: COLORS.textMuted, marginTop: 10},
  fab: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    backgroundColor: COLORS.kuponPurple,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 30,
    elevation: 6,
  },
  fabText: {color: COLORS.white, fontWeight: '700', fontSize: 14},
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 25,
    elevation: 10,
  },
  modalTitle: {fontSize: 20, fontWeight: '700', color: COLORS.kuponPurple, marginBottom: 20, textAlign: 'center'},
  modalLabel: {fontSize: 13, fontWeight: '600', color: '#555', marginBottom: 6, marginTop: 10},
  modalInput: {
    borderWidth: 1.5,
    borderColor: '#DDD',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    backgroundColor: '#F8F9FA',
  },
  modalButtons: {flexDirection: 'row', marginTop: 25, gap: 12},
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#DDD',
    alignItems: 'center',
  },
  saveBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: COLORS.kuponPurple,
    alignItems: 'center',
    elevation: 2,
  },
});

export default KuponScreen;
