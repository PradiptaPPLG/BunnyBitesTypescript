import React from 'react';
// Hapus import NavigationContainer dari sini karena sudah ada di App.tsx
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {RootStackParamList, KasirTabParamList, AdminTabParamList} from '../types';
import {COLORS} from '../theme';

// Screens
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import MenuScreen from '../screens/kasir/MenuScreen';
import TransaksiScreen from '../screens/kasir/TransaksiScreen';
import RiwayatScreen from '../screens/kasir/RiwayatScreen';
import DetailTransaksiScreen from '../screens/kasir/DetailTransaksiScreen';
import OrderStatusScreen from '../screens/kasir/OrderStatusScreen';
import ProfileScreen from '../screens/kasir/ProfileScreen';
import DashboardScreen from '../screens/admin/DashboardScreen';
import ProdukScreen from '../screens/admin/ProdukScreen';
import KuponScreen from '../screens/admin/KuponScreen';
import LaporanScreen from '../screens/admin/LaporanScreen';
import FeedbackScreen from '../screens/admin/FeedbackScreen';
import KokiScreen from '../screens/koki/KokiScreen';

const Stack = createNativeStackNavigator<any>(); // Menggunakan any karena tidak strict
const KasirTab = createBottomTabNavigator<KasirTabParamList>();
const AdminTab = createBottomTabNavigator<AdminTabParamList>();
const GuestTab = createBottomTabNavigator<any>();

// ==========================================
// Bottom Tab - Guest (Customer)
// ==========================================
function GuestTabNavigator() {
  return (
    <GuestTab.Navigator
      screenOptions={{
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: {
          backgroundColor: COLORS.white,
          borderTopColor: COLORS.border,
          borderTopWidth: 1.5,
          paddingBottom: 8,
          paddingTop: 8,
          height: 65,
          elevation: 10,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
        headerStyle: {
          backgroundColor: COLORS.primary,
        },
        headerTintColor: COLORS.white,
        headerTitleStyle: {fontWeight: '700'},
      }}>
      <GuestTab.Screen
        name="Menu"
        component={MenuScreen}
        options={{
          tabBarLabel: 'Menu',
          tabBarIcon: ({color, size}) => <Icon name="silverware-fork-knife" color={color} size={size} />,
          headerShown: false, // Custom header in screen
        }}
      />
      <GuestTab.Screen
        name="Transaksi"
        component={TransaksiScreen}
        options={{
          tabBarLabel: 'Keranjang',
          tabBarIcon: ({color, size}) => <Icon name="cart" color={color} size={size} />,
          headerTitle: '🐰 Keranjang BunnyBites',
        }}
      />
      <GuestTab.Screen
        name="OrderStatus"
        component={OrderStatusScreen}
        options={{
          tabBarLabel: 'Status',
          tabBarIcon: ({color, size}) => <Icon name="clipboard-text-clock" color={color} size={size} />,
          headerTitle: '🔍 Status Pesanan',
        }}
      />
      <GuestTab.Screen
        name="Profil"
        component={ProfileScreen}
        options={{
          tabBarLabel: 'Profil',
          tabBarIcon: ({color, size}) => <Icon name="account-circle" color={color} size={size} />,
          headerTitle: '👤 Profil Saya',
          headerStyle: {backgroundColor: COLORS.primary},
          headerTintColor: COLORS.white,
          headerTitleStyle: {fontWeight: '700'},
        }}
      />
    </GuestTab.Navigator>
  );
}

// ==========================================
// Bottom Tab - Kasir
// ==========================================
function KasirTabNavigator() {
  return (
    <KasirTab.Navigator
      screenOptions={{
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: {
          backgroundColor: COLORS.white,
          borderTopColor: COLORS.border,
          borderTopWidth: 1.5,
          paddingBottom: 8,
          paddingTop: 8,
          height: 65,
          elevation: 10,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
        headerStyle: {
          backgroundColor: COLORS.primary,
        },
        headerTintColor: COLORS.white,
        headerTitleStyle: {fontWeight: '700'},
      }}>
      <KasirTab.Screen
        name="Menu"
        component={MenuScreen}
        options={{
          tabBarLabel: 'Menu',
          tabBarIcon: ({color, size}) => <Icon name="silverware" color={color} size={size} />,
          headerTitle: '🐰 Menu Kasir',
        }}
      />
      <KasirTab.Screen
        name="Transaksi"
        component={TransaksiScreen}
        options={{
          tabBarLabel: 'Transaksi',
          tabBarIcon: ({color, size}) => <Icon name="cart-outline" color={color} size={size} />,
          headerTitle: '🛒 Transaksi',
        }}
      />
      <KasirTab.Screen
        name="Riwayat"
        component={RiwayatScreen}
        options={{
          tabBarLabel: 'Riwayat',
          tabBarIcon: ({color, size}) => <Icon name="history" color={color} size={size} />,
          headerTitle: '📜 Riwayat Transaksi',
        }}
      />
    </KasirTab.Navigator>
  );
}

// ==========================================
// Bottom Tab - Admin
// ==========================================
function AdminTabNavigator() {
  return (
    <AdminTab.Navigator
      screenOptions={{
        tabBarActiveTintColor: '#4361EE',
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: {
          backgroundColor: COLORS.white,
          borderTopColor: '#E0E0E0',
          borderTopWidth: 1,
          paddingBottom: 8,
          paddingTop: 8,
          height: 65,
          elevation: 10,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
        headerStyle: {
          backgroundColor: '#4361EE',
        },
        headerTintColor: COLORS.white,
        headerTitleStyle: {fontWeight: '700'},
      }}>
      <AdminTab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          tabBarLabel: 'Dashboard',
          tabBarIcon: ({color, size}) => <Icon name="view-dashboard" color={color} size={size} />,
          headerTitle: 'Dashboard Admin',
        }}
      />
      <AdminTab.Screen
        name="Produk"
        component={ProdukScreen}
        options={{
          tabBarLabel: 'Produk',
          tabBarIcon: ({color, size}) => <Icon name="package-variant" color={color} size={size} />,
          headerTitle: '📦 Manajemen Produk',
        }}
      />
      <AdminTab.Screen
        name="Kupon"
        component={KuponScreen}
        options={{
          tabBarLabel: 'Kupon',
          tabBarIcon: ({color, size}) => <Icon name="ticket-percent" color={color} size={size} />,
          headerTitle: '🎫 Manajemen Kupon',
        }}
      />
      <AdminTab.Screen
        name="Laporan"
        component={LaporanScreen}
        options={{
          tabBarLabel: 'Laporan',
          tabBarIcon: ({color, size}) => <Icon name="chart-bar" color={color} size={size} />,
          headerTitle: '📊 Laporan Penjualan',
        }}
      />
      <AdminTab.Screen
        name="Feedback"
        component={FeedbackScreen}
        options={{
          tabBarLabel: 'Feedback',
          tabBarIcon: ({color, size}) => <Icon name="message-star" color={color} size={size} />,
          headerTitle: '📝 Feedback Pelanggan',
        }}
      />
    </AdminTab.Navigator>
  );
}

// ==========================================
// Root Stack Navigator
// ==========================================
export default function AppNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="GuestTabs"
      screenOptions={{headerShown: false}}>
      <Stack.Screen name="GuestTabs" component={GuestTabNavigator} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
      <Stack.Screen name="KasirTabs" component={KasirTabNavigator} />
      <Stack.Screen name="AdminTabs" component={AdminTabNavigator} />
      <Stack.Screen
        name="KokiHome"
        component={KokiScreen}
        options={{
          headerShown: true,
          headerTitle: '👨‍🍳 Antrian Pesanan',
          headerStyle: {backgroundColor: COLORS.primary},
          headerTintColor: COLORS.white,
        }}
      />
      <Stack.Screen
        name="DetailTransaksi"
        component={DetailTransaksiScreen}
        options={{
          headerShown: true,
          headerTitle: '📋 Detail Transaksi',
          headerStyle: {backgroundColor: COLORS.primary},
          headerTintColor: COLORS.white,
        }}
      />
    </Stack.Navigator>
  );
}
