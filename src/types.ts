// ==========================================
// TypeScript Interfaces untuk BunnyBites
// ==========================================

export interface User {
  id: string;
  username: string;
  password: string;
  role: 'admin' | 'kasir' | 'koki';
}

export interface Produk {
  id: string;
  nama_produk: string;
  harga: number;
  foto: string;
  status: 'aktif' | 'nonaktif';
  kategori: 'makanan' | 'minuman' | 'cemilan';
}

export interface TransaksiItem {
  id_produk: string;
  nama_produk: string;
  harga: number;
  qty: number;
  subtotal: number;
}

export interface Transaksi {
  id: string;
  id_user: string;
  nama_pemesan: string;
  no_meja: string;
  total: number;
  diskon: number;
  status: 'menunggu' | 'diproses' | 'selesai' | 'dibatalkan';
  metode_pembayaran?: 'cash' | 'qris';
  tanggal: any; // Firebase Timestamp
  id_kupon: string | null;
  hidden_koki: boolean;
  items: TransaksiItem[];
}

export interface Kupon {
  id: string;
  kode_kupon: string;
  diskon_persen: number;
  deskripsi: string;
  status: 'aktif' | 'terpakai' | 'nonaktif';
  tanggal_mulai: any;
  tanggal_kadaluarsa: any;
  digunakan_oleh: string | null;
  id_transaksi: string | null;
}

export interface CartItem {
  produk: Produk;
  qty: number;
}

// Navigation param types
export type RootStackParamList = {
  Login: undefined;
  KasirTabs: undefined;
  AdminTabs: undefined;
  KokiHome: undefined;
  DetailTransaksi: {transaksiId: string};
};

export type KasirTabParamList = {
  Menu: undefined;
  Transaksi: undefined;
  Riwayat: undefined;
};

export type AdminTabParamList = {
  Dashboard: undefined;
  Produk: undefined;
  Kupon: undefined;
  Laporan: undefined;
  Feedback: undefined;
};
