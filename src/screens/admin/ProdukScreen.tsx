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
  Image,
} from 'react-native';
import ImagePicker from 'react-native-image-crop-picker';
import storage from '@react-native-firebase/storage';
import {COLORS, SIZES} from '../../theme';
import {db} from '../../firebase';
import {Produk} from '../../types';

const ProdukScreen = () => {
  const [produkList, setProdukList] = useState<Produk[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [editProduk, setEditProduk] = useState<Produk | null>(null);
  const [form, setForm] = useState({
    nama_produk: '',
    harga: '',
    kategori: 'makanan',
    foto: '',
    fotoData: '',
    mime: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const unsubscribe = db
      .collection('produk')
      .orderBy('kategori')
      .onSnapshot((snapshot: any) => {
        const data: Produk[] = [];
        snapshot.forEach((doc: any) => data.push({id: doc.id, ...doc.data()} as Produk));
        setProdukList(data);
        setLoading(false);
      });
    return () => unsubscribe();
  }, []);

  const handleSave = async () => {
    if (!form.nama_produk.trim() || !form.harga) {
      Alert.alert('Oops!', 'Nama dan harga harus diisi!');
      return;
    }

    setSaving(true);
    let finalFotoUrl = form.foto;

    try {
      // Jika user memilih gambar baru, upload data base64
      if (form.fotoData) {
        const ext = form.mime === 'image/png' ? 'png' : 'jpg';
        const filename = `${Date.now()}_produk.${ext}`;
        const ref = storage().ref(`produk_images/${filename}`);
        
        // Gunakan putString base64 untuk menghindari error "object-not-found" atau error URI Android
        await ref.putString(form.fotoData, 'base64', {contentType: form.mime});
        finalFotoUrl = await ref.getDownloadURL();
      }

      if (editProduk) {
        await db.collection('produk').doc(editProduk.id).update({
          nama_produk: form.nama_produk,
          harga: parseInt(form.harga, 10),
          kategori: form.kategori,
          foto: finalFotoUrl,
        });
        Alert.alert('✅ Berhasil', 'Produk berhasil diupdate!');
      } else {
        await db.collection('produk').add({
          nama_produk: form.nama_produk,
          harga: parseInt(form.harga, 10),
          kategori: form.kategori,
          status: 'aktif',
          foto: finalFotoUrl,
        });
        Alert.alert('✅ Berhasil', 'Produk berhasil ditambahkan!');
      }
      setModalVisible(false);
      resetForm();
    } catch (err: any) {
      Alert.alert('Error Menyimpan', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (produk: Produk) => {
    const newStatus = produk.status === 'aktif' ? 'nonaktif' : 'aktif';
    await db.collection('produk').doc(produk.id).update({status: newStatus});
  };

  const handleDelete = (produk: Produk) => {
    Alert.alert('Hapus Produk', `Hapus "${produk.nama_produk}"?`, [
      {text: 'Batal'},
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          await db.collection('produk').doc(produk.id).delete();
        },
      },
    ]);
  };

  const openEdit = (produk: Produk) => {
    setEditProduk(produk);
    setForm({
      nama_produk: produk.nama_produk,
      harga: produk.harga.toString(),
      kategori: produk.kategori,
      foto: produk.foto || '',
      fotoData: '',
      mime: '',
    });
    setModalVisible(true);
  };

  const resetForm = () => {
    setEditProduk(null);
    setForm({
      nama_produk: '',
      harga: '',
      kategori: 'makanan',
      foto: '',
      fotoData: '',
      mime: '',
    });
  };

  const handleSelectFoto = async () => {
    try {
      const image = await ImagePicker.openPicker({
        width: 500,
        height: 500,
        cropping: true,
        includeBase64: true,
      });
      if (image && image.path && (image as any).data) {
        setForm({
          ...form,
          foto: image.path,
          fotoData: (image as any).data,
          mime: image.mime || 'image/jpeg',
        });
      }
    } catch (e) {
      console.log('User cancelled image picker');
    }
  };

  const getCategoryColor = (kategori: string) => {
    switch (kategori) {
      case 'makanan': return '#ff6b6b';
      case 'minuman': return '#4ecdc4';
      case 'cemilan': return '#ffd166';
      default: return '#999';
    }
  };

  const formatRupiah = (num: number) => 'Rp ' + num.toLocaleString('id-ID');

  // Stats
  const aktifCount = produkList.filter(p => p.status === 'aktif').length;
  const makananCount = produkList.filter(p => p.kategori === 'makanan' && p.status === 'aktif').length;
  const minumanCount = produkList.filter(p => p.kategori === 'minuman' && p.status === 'aktif').length;
  const cemilanCount = produkList.filter(p => p.kategori === 'cemilan' && p.status === 'aktif').length;

  const renderProduk = ({item}: {item: Produk}) => (
    <View style={styles.productRow}>
      <View style={[styles.catDot, {backgroundColor: getCategoryColor(item.kategori)}]} />
      <View style={{flex: 1}}>
        <Text style={styles.productName} numberOfLines={1}>{item.nama_produk}</Text>
        <Text style={styles.productPrice}>{formatRupiah(item.harga)}</Text>
      </View>
      <View
        style={[
          styles.statusBadge,
          {backgroundColor: item.status === 'aktif' ? '#d4edda' : '#f8d7da'},
        ]}>
        <Text
          style={{
            fontSize: 10,
            fontWeight: '700',
            color: item.status === 'aktif' ? '#155724' : '#721c24',
          }}>
          {item.status.toUpperCase()}
        </Text>
      </View>
      <TouchableOpacity style={styles.actionBtn} onPress={() => handleToggle(item)}>
        <Text style={{fontSize: 16}}>🔄</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.actionBtn} onPress={() => openEdit(item)}>
        <Text style={{fontSize: 16}}>✏️</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.actionBtn} onPress={() => handleDelete(item)}>
        <Text style={{fontSize: 16}}>🗑️</Text>
      </TouchableOpacity>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4361EE" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Stats */}
      <View style={styles.statsRow}>
        <View style={[styles.statMini, {borderLeftColor: '#ff6b6b'}]}>
          <Text style={styles.statMiniValue}>{makananCount}</Text>
          <Text style={styles.statMiniLabel}>Makanan</Text>
        </View>
        <View style={[styles.statMini, {borderLeftColor: '#4ecdc4'}]}>
          <Text style={styles.statMiniValue}>{minumanCount}</Text>
          <Text style={styles.statMiniLabel}>Minuman</Text>
        </View>
        <View style={[styles.statMini, {borderLeftColor: '#ffd166'}]}>
          <Text style={styles.statMiniValue}>{cemilanCount}</Text>
          <Text style={styles.statMiniLabel}>Cemilan</Text>
        </View>
      </View>

      {/* Product List */}
      <FlatList
        data={produkList}
        keyExtractor={item => item.id}
        renderItem={renderProduk}
        contentContainerStyle={{padding: 15, paddingBottom: 80}}
        showsVerticalScrollIndicator={false}
      />

      {/* Add FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => {
          resetForm();
          setModalVisible(true);
        }}>
        <Text style={styles.fabText}>+ Tambah</Text>
      </TouchableOpacity>

      {/* Add/Edit Modal */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              {editProduk ? '✏️ Edit Produk' : '➕ Tambah Produk'}
            </Text>

            <Text style={styles.modalLabel}>Foto Produk (Opsi 1:1)</Text>
            <TouchableOpacity style={styles.fotoPickerBtn} onPress={handleSelectFoto}>
              {form.foto ? (
                <Image source={{uri: form.foto}} style={styles.fotoPreview} />
              ) : (
                <View style={styles.fotoPlaceholder}>
                  <Text style={{fontSize: 28}}>📷</Text>
                  <Text style={styles.fotoPlaceholderText}>Pilih Foto</Text>
                </View>
              )}
            </TouchableOpacity>

            <Text style={styles.modalLabel}>Nama Produk</Text>
            <TextInput
              style={styles.modalInput}
              value={form.nama_produk}
              onChangeText={v => setForm({...form, nama_produk: v})}
              placeholder="Masukkan nama produk"
            />

            <Text style={styles.modalLabel}>Harga</Text>
            <TextInput
              style={styles.modalInput}
              value={form.harga}
              onChangeText={v => setForm({...form, harga: v})}
              placeholder="Masukkan harga"
              keyboardType="numeric"
            />

            <Text style={styles.modalLabel}>Kategori</Text>
            <View style={styles.categoryPicker}>
              {['makanan', 'minuman', 'cemilan'].map(k => (
                <TouchableOpacity
                  key={k}
                  style={[
                    styles.catPickerBtn,
                    form.kategori === k && {
                      backgroundColor: getCategoryColor(k),
                      borderColor: getCategoryColor(k),
                    },
                  ]}
                  onPress={() => setForm({...form, kategori: k})}>
                  <Text
                    style={[
                      styles.catPickerText,
                      form.kategori === k && {color: COLORS.white},
                    ]}>
                    {k.charAt(0).toUpperCase() + k.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelModalBtn}
                disabled={saving}
                onPress={() => setModalVisible(false)}>
                <Text style={styles.cancelModalText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveModalBtn} onPress={handleSave} disabled={saving}>
                {saving ? (
                   <ActivityIndicator color={COLORS.white} />
                ) : (
                   <Text style={styles.saveModalText}>💾 Simpan</Text>
                )}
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
  statsRow: {
    flexDirection: 'row',
    padding: 15,
    gap: 10,
  },
  statMini: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 15,
    borderLeftWidth: 4,
    elevation: 3,
    alignItems: 'center',
  },
  statMiniValue: {fontSize: 22, fontWeight: '800', color: '#333'},
  statMiniLabel: {fontSize: 11, color: '#666', marginTop: 4, fontWeight: '600'},
  productRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
    elevation: 2,
    gap: 8,
  },
  catDot: {width: 12, height: 12, borderRadius: 6},
  productName: {fontSize: 14, fontWeight: '600', color: '#333'},
  productPrice: {fontSize: 12, color: '#4ecdc4', fontWeight: '600', marginTop: 2},
  statusBadge: {paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10},
  actionBtn: {padding: 4},
  fab: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    backgroundColor: '#4361EE',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 30,
    elevation: 6,
  },
  fabText: {color: COLORS.white, fontWeight: '700', fontSize: 15},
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
  modalTitle: {fontSize: 20, fontWeight: '700', color: '#4361EE', marginBottom: 20, textAlign: 'center'},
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
  categoryPicker: {flexDirection: 'row', gap: 8, marginTop: 5},
  catPickerBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#DDD',
    alignItems: 'center',
  },
  catPickerText: {fontSize: 13, fontWeight: '600', color: '#555'},
  modalButtons: {flexDirection: 'row', marginTop: 25, gap: 12},
  cancelModalBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#DDD',
    alignItems: 'center',
  },
  cancelModalText: {color: '#666', fontWeight: '600'},
  saveModalBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#4361EE',
    alignItems: 'center',
    elevation: 2,
  },
  saveModalText: {color: COLORS.white, fontWeight: '700'},
  fotoPickerBtn: {
    alignSelf: 'flex-start',
    marginBottom: 5,
  },
  fotoPreview: {
    width: 90,
    height: 90,
    borderRadius: 15,
  },
  fotoPlaceholder: {
    width: 90,
    height: 90,
    backgroundColor: '#F8F9FA',
    borderWidth: 1.5,
    borderColor: '#DDD',
    borderStyle: 'dashed',
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fotoPlaceholderText: {
    fontSize: 10,
    color: '#999',
    marginTop: 4,
  },
});

export default ProdukScreen;
