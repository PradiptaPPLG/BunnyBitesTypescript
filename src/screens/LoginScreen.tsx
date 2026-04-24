import React, {useState} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {COLORS, SIZES} from '../theme';
import {db} from '../firebase';

const LoginScreen = ({navigation}: any) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'admin' | 'koki' | 'kasir'>('kasir');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showLogin, setShowLogin] = useState(true); // Tampilkan otomatis untuk member
  const [tapCount, setTapCount] = useState(0);
  const [error, setError] = useState('');

  let tapTimeout: any;

  const handleSecretTap = () => {
    setTapCount(prev => {
      const newCount = prev + 1;
      if (newCount >= 5) {
        setShowLogin(true);
        return 0;
      }
      return newCount;
    });

    clearTimeout(tapTimeout);
    tapTimeout = setTimeout(() => {
      setTapCount(0);
    }, 1000);
  };

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) {
      setError('Username dan password harus diisi.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const snapshot = await db
        .collection('users')
        .where('username', '==', username.trim())
        .get();

      if (snapshot.empty) {
        setError('Username tidak ditemukan.');
        setLoading(false);
        return;
      }

      const userDoc = snapshot.docs[0];
      const userData = userDoc.data();

      if (userData.password !== password) {
        setError('Username atau password salah.');
        setLoading(false);
        return;
      }

      // Navigate based on role
      switch (userData.role) {
        case 'customer':
          await AsyncStorage.setItem('userSession', JSON.stringify({
            id: userDoc.id,
            nama: userData.nama,
            username: userData.username,
            role: 'customer',
          }));
          navigation.reset({index: 0, routes: [{name: 'GuestTabs'}]});
          break;
        case 'admin':
          navigation.reset({index: 0, routes: [{name: 'AdminTabs'}]});
          break;
        case 'kasir':
          navigation.reset({index: 0, routes: [{name: 'KasirTabs'}]});
          break;
        case 'koki':
          navigation.reset({index: 0, routes: [{name: 'KokiHome'}]});
          break;
        default:
          setError('Role tidak dikenali.');
      }
    } catch (err: any) {
      setError('Gagal koneksi ke server: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar backgroundColor={COLORS.primary} barStyle="light-content" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled">
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity activeOpacity={1} onPress={handleSecretTap}>
            <Text style={styles.logoEmoji}>🐰</Text>
            <Text style={styles.brandTitle}>BUNNYBITES POS</Text>
            <Text style={styles.brandSubtitle}>Sistem Kasir Mobile</Text>
          </TouchableOpacity>
        </View>

        {/* Form */}
        <View style={styles.formContainer}>
          {!showLogin && (
            <Text style={styles.welcomeText}>
              Selamat Datang di BunnyBites! Mau pesan lezat hari ini?
            </Text>
          )}

          {showLogin && (
            <View style={{width: '100%', alignItems: 'center'}}>
              {error ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>⚠️ {error}</Text>
                </View>
              ) : null}

              <Text style={styles.label}>Username</Text>
              <View style={styles.inputContainer}>
                <Text style={styles.inputIcon}>👤</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Masukkan username"
                  placeholderTextColor={COLORS.textMuted}
                  value={username}
                  onChangeText={setUsername}
                  autoCapitalize="none"
                />
              </View>

              <Text style={styles.label}>Password</Text>
              <View style={styles.inputContainer}>
                <Text style={styles.inputIcon}>🔒</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Masukkan password"
                  placeholderTextColor={COLORS.textMuted}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                  <Text style={styles.togglePass}>
                    {showPassword ? '🙈' : '👁️'}
                  </Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={[styles.loginBtn, loading && styles.loginBtnDisabled]}
                onPress={handleLogin}
                disabled={loading}>
                {loading ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <Text style={styles.loginBtnText}>🚀 Login</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={{marginTop: 15}}
                onPress={() => navigation.navigate('Register')}>
                <Text style={{color: COLORS.primary, fontWeight: '700', fontSize: 14}}>
                  Belum punya akun? Daftar Member BunnyBites 🐰
                </Text>
              </TouchableOpacity>

              <Text style={styles.infoText}>
                Jika mengalami kendala saat login,{'\n'}hubungi administrator sistem.
              </Text>
            </View>
          )}

          <TouchableOpacity
            style={styles.guestBtn}
            onPress={() => navigation.navigate('GuestTabs')}>
            <Text style={styles.guestBtnText}>
              🐰 Pesan Sekarang (Tanpa Login)
            </Text>
          </TouchableOpacity>

          <Text style={styles.copyright}>
            BunnyBites © 2026 - All rights reserved
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bgPink,
  },
  scrollContent: {
    flexGrow: 1,
  },
  header: {
    backgroundColor: COLORS.primary,
    paddingVertical: 40,
    paddingHorizontal: 20,
    alignItems: 'center',
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    elevation: 8,
  },
  logoEmoji: {
    fontSize: 60,
    marginBottom: 8,
  },
  brandTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.white,
    letterSpacing: 2,
  },
  brandSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 4,
  },
  welcomeText: {
    fontSize: 15,
    color: COLORS.textDark,
    textAlign: 'center',
    marginBottom: 20,
    fontWeight: '600',
    paddingHorizontal: 10,
  },
  formContainer: {
    padding: 30,
    marginTop: 10,
  },
  errorBox: {
    backgroundColor: COLORS.errorBg,
    borderWidth: 1,
    borderColor: '#FFCDD2',
    borderRadius: SIZES.borderRadiusSmall,
    padding: 12,
    marginBottom: 18,
  },
  errorText: {
    color: COLORS.error,
    textAlign: 'center',
    fontSize: 14,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textDark,
    marginBottom: 8,
    marginTop: 10,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.yellowLight,
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: SIZES.borderRadiusLarge, // 20
    paddingHorizontal: 12,
    marginBottom: 8,
  },
  inputIcon: {
    fontSize: 18,
    marginRight: 8,
  },
  input: {
    flex: 1,
    height: 50,
    fontSize: 16,
    color: COLORS.textDark,
    borderRadius: SIZES.borderRadiusLarge, // 20
  },
  togglePass: {
    fontSize: 20,
    padding: 4,
  },
  loginBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: SIZES.borderRadiusLarge, // 20
    alignItems: 'center',
    width: '100%',
    marginTop: 20,
    elevation: 4,
  },
  loginBtnDisabled: {
    opacity: 0.7,
  },
  loginBtnText: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: '700',
  },
  guestBtn: {
    backgroundColor: COLORS.bgPink,
    paddingVertical: 14,
    borderRadius: SIZES.borderRadiusLarge, // 20
    alignItems: 'center',
    width: '100%',
    borderWidth: 2,
    borderColor: COLORS.primary,
    elevation: 2,
    marginTop: 15,
  },
  guestBtnText: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  infoText: {
    textAlign: 'center',
    marginTop: 20,
    fontSize: 13,
    color: COLORS.textLight,
    lineHeight: 20,
  },
  seedBtn: {
    borderWidth: 2,
    borderColor: COLORS.green,
    borderStyle: 'dashed',
    paddingVertical: 12,
    borderRadius: SIZES.borderRadiusSmall,
    alignItems: 'center',
    marginTop: 20,
  },
  seedBtnText: {
    color: COLORS.green,
    fontSize: 14,
    fontWeight: '600',
  },
  copyright: {
    textAlign: 'center',
    marginTop: 20,
    fontSize: 12,
    color: COLORS.textMuted,
  },
});

export default LoginScreen;
