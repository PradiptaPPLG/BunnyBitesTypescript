import React, {useEffect, useState, useRef} from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Image,
  Animated,
  ActivityIndicator,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {COLORS, SIZES} from '../../theme';
import {db} from '../../firebase';
import {Produk} from '../../types';
import {useCart} from '../../components/CartContext';

const CATEGORIES = [
  {key: 'semua', label: '📦 Semua', color: COLORS.primary},
  {key: 'makanan', label: '🍚 Makanan', color: COLORS.kategoriMakananText},
  {key: 'minuman', label: '🥤 Minuman', color: COLORS.kategoriMinumanText},
  {key: 'cemilan', label: '🍿 Cemilan', color: COLORS.kategoriCemilanText},
];

const MenuScreen = ({navigation}: any) => {
  const [produkList, setProdukList] = useState<Produk[]>([]);
  const [filteredList, setFilteredList] = useState<Produk[]>([]);
  const [activeCategory, setActiveCategory] = useState('semua');
  const [loading, setLoading] = useState(true);
  const [toastAnim] = useState(new Animated.Value(0)); // Animasi opacity untuk toast
  const [toastMsg, setToastMsg] = useState('');
  const {addToCart, getItemCount} = useCart();
  const insets = useSafeAreaInsets();

  const tapTimeout = useRef<any>(null);
  const [tapCount, setTapCount] = useState(0);

  const handleSecretTap = () => {
    const nextCount = tapCount + 1;
    if (nextCount >= 5) {
      setTapCount(0);
      navigation.navigate('Login');
    } else {
      setTapCount(nextCount);
    }

    if (tapTimeout.current) clearTimeout(tapTimeout.current);
    tapTimeout.current = setTimeout(() => {
      setTapCount(0);
    }, 1000);
  };

  useEffect(() => {
    const unsubscribe = db
      .collection('produk')
      .where('status', '==', 'aktif')
      .onSnapshot((snapshot: any) => {
        const data: Produk[] = [];
        snapshot.forEach((doc: any) => {
          data.push({id: doc.id, ...doc.data()} as Produk);
        });
        // Sort: makanan → minuman → cemilan
        data.sort((a, b) => {
          const order: Record<string, number> = {makanan: 1, minuman: 2, cemilan: 3};
          return (order[a.kategori] || 4) - (order[b.kategori] || 4);
        });
        setProdukList(data);
        setLoading(false);
      });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (activeCategory === 'semua') {
      setFilteredList(produkList);
    } else {
      setFilteredList(
        produkList.filter(p => p.kategori === activeCategory),
      );
    }
  }, [activeCategory, produkList]);

  const handleAddToCart = (produk: Produk) => {
    addToCart(produk);
    showToast(`${produk.nama_produk} masuk keranjang BunnyBites!`);
  };

  const showToast = (msg: string) => {
    setToastMsg(msg);
    Animated.sequence([
      Animated.timing(toastAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.delay(1000),
      Animated.timing(toastAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const getCategoryBadgeStyle = (kategori: string) => {
    switch (kategori) {
      case 'makanan':
        return {bg: COLORS.kategoriMakananBg, text: COLORS.kategoriMakananText};
      case 'minuman':
        return {bg: COLORS.kategoriMinumanBg, text: COLORS.kategoriMinumanText};
      case 'cemilan':
        return {bg: COLORS.kategoriCemilanBg, text: COLORS.kategoriCemilanText};
      default:
        return {bg: '#EEE', text: '#333'};
    }
  };

  const formatRupiah = (num: number) =>
    'Rp ' + num.toLocaleString('id-ID');

  const renderProduct = ({item}: {item: Produk}) => {
    const badge = getCategoryBadgeStyle(item.kategori);
    return (
      <View style={styles.card}>
        <View style={[styles.categoryBadge, {backgroundColor: badge.bg}]}>
          <Text style={[styles.categoryBadgeText, {color: badge.text}]}>
            {item.kategori.charAt(0).toUpperCase() + item.kategori.slice(1)}
          </Text>
        </View>

        {item.foto ? (
          <Image source={{uri: item.foto}} style={styles.productImage} />
        ) : (
          <View style={styles.productImagePlaceholder}>
            <Text style={styles.placeholderEmoji}>
              {item.kategori === 'makanan'
                ? '🍽️'
                : item.kategori === 'minuman'
                ? '🥤'
                : '🍿'}
            </Text>
          </View>
        )}

        <Text style={styles.productName} numberOfLines={2}>
          {item.nama_produk}
        </Text>
        <View style={styles.priceContainer}>
          <Text style={styles.priceText}>{formatRupiah(item.harga)}</Text>
        </View>

        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => handleAddToCart(item)}>
          <Text style={styles.addBtnText}>➕ Tambah</Text>
        </TouchableOpacity>
      </View>
    );
  };

  const cartCount = getItemCount();

  return (
    <View style={styles.container}>
      {/* Welcome Header & Admin Login Secret */}
      <TouchableOpacity 
        style={[styles.customHeader, {paddingTop: Math.max(insets.top, 15)}]}
        activeOpacity={1}
        onPress={handleSecretTap}>
        <View style={styles.headerTextContainer}>
          <Text style={styles.welcomeText}>Selamat Datang di BunnyBites!</Text>
          <Text style={styles.subtitleText}>Silakan pilih menu favoritmu 🐰</Text>
        </View>
      </TouchableOpacity>

      {/* Category Filter */}
      <View style={styles.filterContainer}>
        <FlatList
          data={CATEGORIES}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={item => item.key}
          renderItem={({item}) => (
            <TouchableOpacity
              style={[
                styles.filterBtn,
                activeCategory === item.key && styles.filterBtnActive,
              ]}
              onPress={() => setActiveCategory(item.key)}>
              <Text
                style={[
                  styles.filterBtnText,
                  activeCategory === item.key && styles.filterBtnTextActive,
                ]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {/* Products Grid */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Memuat menu...</Text>
        </View>
      ) : filteredList.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>📋</Text>
          <Text style={styles.emptyTitle}>Belum Ada Produk</Text>
          <Text style={styles.emptySubtitle}>
            Tidak ada produk di kategori ini.
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredList}
          numColumns={2}
          keyExtractor={item => item.id}
          renderItem={renderProduct}
          contentContainerStyle={styles.gridContainer}
          columnWrapperStyle={styles.columnWrapper}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Cart FAB */}
      {cartCount > 0 && (
        <TouchableOpacity
          style={styles.cartFab}
          onPress={() => navigation.navigate('Transaksi')}>
          <Text style={styles.cartFabText}>🛒</Text>
          <View style={styles.cartBadge}>
            <Text style={styles.cartBadgeText}>{cartCount}</Text>
          </View>
        </TouchableOpacity>
      )}

      {/* Floating Toast Notification */}
      <Animated.View style={[styles.toastContainer, {opacity: toastAnim}]}>
        <Text style={styles.toastText}>✅ {toastMsg}</Text>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bgPink,
  },
  customHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingBottom: 15,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1.5,
    borderBottomColor: COLORS.yellowLight,
  },
  headerTextContainer: {
    flex: 1,
  },
  welcomeText: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.primary,
  },
  subtitleText: {
    fontSize: 14,
    color: COLORS.textMedium,
    marginTop: 4,
  },
  filterContainer: {
    paddingVertical: 12,
    paddingHorizontal: 10,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1.5,
    borderBottomColor: COLORS.border,
    elevation: 3,
  },
  filterBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 25,
    backgroundColor: COLORS.yellowLight,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    marginHorizontal: 5,
  },
  filterBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textMedium,
  },
  filterBtnTextActive: {
    color: COLORS.white,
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
  gridContainer: {
    padding: 10,
    paddingBottom: 90,
  },
  columnWrapper: {
    justifyContent: 'space-between',
  },
  card: {
    width: '48%',
    backgroundColor: COLORS.white,
    borderRadius: SIZES.borderRadius,
    padding: 12,
    marginBottom: 15,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    elevation: 4,
    alignItems: 'center',
  },
  categoryBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  categoryBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  productImage: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 2,
    borderColor: COLORS.yellowLight,
  },
  productImagePlaceholder: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 12,
    marginBottom: 10,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.bgPink,
    borderWidth: 2,
    borderColor: COLORS.yellowLight,
  },
  placeholderEmoji: {
    fontSize: 40,
  },
  productName: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
    textAlign: 'center',
    marginBottom: 6,
    minHeight: 36,
  },
  priceContainer: {
    backgroundColor: COLORS.yellowLight,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
    marginBottom: 10,
  },
  priceText: {
    color: COLORS.green,
    fontWeight: '700',
    fontSize: 14,
  },
  addBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: SIZES.borderRadiusLarge, // 20
    elevation: 2,
  },
  addBtnText: {
    color: COLORS.white,
    fontWeight: '600',
    fontSize: 13,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyIcon: {
    fontSize: 60,
    marginBottom: 15,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.primary,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  cartFab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
  },
  cartFabText: {
    fontSize: 28,
  },
  cartBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: COLORS.green,
    borderRadius: 12,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cartBadgeText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
  },
  toastContainer: {
    position: 'absolute',
    bottom: 90,
    alignSelf: 'center',
    backgroundColor: 'rgba(50, 50, 50, 0.9)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 25,
    elevation: 5,
  },
  toastText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '600',
  },
});

export default MenuScreen;
