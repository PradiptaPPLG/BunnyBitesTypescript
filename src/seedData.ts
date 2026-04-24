// ==========================================
// Seed Data - Masukkan data contoh ke Firestore
// Panggil seedAllData() sekali untuk isi database
// ==========================================

import {db} from './firebase';

const SAMPLE_USERS = [
  {username: 'admin', password: 'admin123', role: 'admin'},
  {username: 'kasir1', password: 'kasir123', role: 'kasir'},
  {username: 'kasir2', password: 'kasir123', role: 'kasir'},
  {username: 'koki1', password: 'koki123', role: 'koki'},
];

const SAMPLE_PRODUK = [
  // Makanan
  {
    nama_produk: 'Ayam Goreng Crispy',
    harga: 25000,
    foto: '',
    status: 'aktif',
    kategori: 'makanan',
  },
  {
    nama_produk: 'Nasi Goreng Spesial',
    harga: 22000,
    foto: '',
    status: 'aktif',
    kategori: 'makanan',
  },
  {
    nama_produk: 'Mie Goreng Pedas',
    harga: 18000,
    foto: '',
    status: 'aktif',
    kategori: 'makanan',
  },
  {
    nama_produk: 'Burger BunnyBites',
    harga: 30000,
    foto: '',
    status: 'aktif',
    kategori: 'makanan',
  },
  {
    nama_produk: 'Sate Ayam (10 tusuk)',
    harga: 28000,
    foto: '',
    status: 'aktif',
    kategori: 'makanan',
  },
  // Minuman
  {
    nama_produk: 'Boba Milk Tea',
    harga: 15000,
    foto: '',
    status: 'aktif',
    kategori: 'minuman',
  },
  {
    nama_produk: 'Es Kopi Susu',
    harga: 18000,
    foto: '',
    status: 'aktif',
    kategori: 'minuman',
  },
  {
    nama_produk: 'Jus Alpukat',
    harga: 14000,
    foto: '',
    status: 'aktif',
    kategori: 'minuman',
  },
  {
    nama_produk: 'Thai Tea',
    harga: 12000,
    foto: '',
    status: 'aktif',
    kategori: 'minuman',
  },
  {
    nama_produk: 'Lemon Squash',
    harga: 10000,
    foto: '',
    status: 'aktif',
    kategori: 'minuman',
  },
  // Cemilan
  {
    nama_produk: 'Kentang Goreng',
    harga: 15000,
    foto: '',
    status: 'aktif',
    kategori: 'cemilan',
  },
  {
    nama_produk: 'Chicken Nugget',
    harga: 18000,
    foto: '',
    status: 'aktif',
    kategori: 'cemilan',
  },
  {
    nama_produk: 'Roti Bakar Coklat',
    harga: 12000,
    foto: '',
    status: 'aktif',
    kategori: 'cemilan',
  },
  {
    nama_produk: 'Pisang Goreng Keju',
    harga: 10000,
    foto: '',
    status: 'aktif',
    kategori: 'cemilan',
  },
  {
    nama_produk: 'Cireng Isi',
    harga: 8000,
    foto: '',
    status: 'aktif',
    kategori: 'cemilan',
  },
];

const SAMPLE_KUPON = [
  {
    kode_kupon: 'BUNNY10',
    diskon_persen: 10,
    deskripsi: 'Diskon 10% untuk semua menu!',
    status: 'aktif',
    tanggal_mulai: new Date('2026-01-01'),
    tanggal_kadaluarsa: new Date('2026-12-31'),
    digunakan_oleh: null,
    id_transaksi: null,
  },
  {
    kode_kupon: 'HEMAT20',
    diskon_persen: 20,
    deskripsi: 'Diskon 20% spesial BunnyBites!',
    status: 'aktif',
    tanggal_mulai: new Date('2026-01-01'),
    tanggal_kadaluarsa: new Date('2026-06-30'),
    digunakan_oleh: null,
    id_transaksi: null,
  },
  {
    kode_kupon: 'WELCOME5',
    diskon_persen: 5,
    deskripsi: 'Diskon 5% untuk pelanggan baru',
    status: 'aktif',
    tanggal_mulai: new Date('2026-01-01'),
    tanggal_kadaluarsa: new Date('2026-12-31'),
    digunakan_oleh: null,
    id_transaksi: null,
  },
];

export const seedUsers = async (): Promise<number> => {
  let count = 0;
  const batch = db.batch();
  for (const user of SAMPLE_USERS) {
    const ref = db.collection('users').doc();
    batch.set(ref, user);
    count++;
  }
  await batch.commit();
  return count;
};

export const seedProduk = async (): Promise<number> => {
  let count = 0;
  const batch = db.batch();
  for (const produk of SAMPLE_PRODUK) {
    const ref = db.collection('produk').doc();
    batch.set(ref, produk);
    count++;
  }
  await batch.commit();
  return count;
};

export const seedKupon = async (): Promise<number> => {
  let count = 0;
  const batch = db.batch();
  for (const kupon of SAMPLE_KUPON) {
    const ref = db.collection('kupon').doc();
    batch.set(ref, kupon);
    count++;
  }
  await batch.commit();
  return count;
};

export const seedAllData = async (): Promise<string> => {
  try {
    const userCount = await seedUsers();
    const produkCount = await seedProduk();
    const kuponCount = await seedKupon();
    return `✅ Seed berhasil!\n👤 ${userCount} users\n📦 ${produkCount} produk\n🎫 ${kuponCount} kupon`;
  } catch (error: any) {
    return `❌ Seed gagal: ${error.message}`;
  }
};
