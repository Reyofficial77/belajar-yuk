import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button } from '../components/Button';
import { Header } from '../components/Header';
import { useUser } from '../context/UserContext';
import type { RootStackParamList } from '../navigation/types';
import { apiLogin, apiRegister } from '../services/api';
import { colors, radius, spacing, typography } from '../theme/tokens';

type Props = NativeStackScreenProps<RootStackParamList, 'Auth'>;

export const AuthScreen: React.FC<Props> = ({ navigation, route }) => {
  const { profile, setAuthenticatedSession } = useUser();
  const [mode, setMode] = useState<'login' | 'register'>(route.params?.mode ?? 'login');
  const [name, setName] = useState(profile?.name ?? '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!email.trim() || !password) {
      setError('Email dan kata sandi wajib diisi.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await apiLogin({ email: email.trim(), password });
        await setAuthenticatedSession(res.token, res.user);
      } else {
        const res = await apiRegister({
          email: email.trim(),
          password,
          name: name.trim() || profile?.name || 'Pelajar',
          education_level: profile?.education_level || 'SMP',
          age: profile?.age || 14,
          avatar_type: 'preset',
          avatar_uri: profile?.avatar_type === 'preset' ? profile.avatar_uri : 'male_1',
        });
        await setAuthenticatedSession(res.token, res.user);
      }
      if (navigation.canGoBack()) {
        navigation.goBack();
      }
    } catch (err: any) {
      setError(err?.message || 'Gagal terhubung ke server autentikasi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <Header
        title={mode === 'login' ? 'Masuk Akun' : 'Daftar Akun'}
        onBack={() => navigation.goBack()}
      />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.heading}>
            {mode === 'login' ? 'Sinkronkan Progres Belajar' : 'Buat Akun Belajar Yuk!'}
          </Text>
          <Text style={styles.desc}>
            Login bersifat opsional. Dengan akun, progres kuis dan bookmark Anda tersinkronisasi aman melalui server saat online.
          </Text>

          <View style={styles.tabRow}>
            <Pressable
              onPress={() => setMode('login')}
              style={[styles.tabBtn, mode === 'login' && styles.tabBtnActive]}
            >
              <Text style={[styles.tabText, mode === 'login' && styles.tabTextActive]}>
                Masuk
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setMode('register')}
              style={[styles.tabBtn, mode === 'register' && styles.tabBtnActive]}
            >
              <Text style={[styles.tabText, mode === 'register' && styles.tabTextActive]}>
                Daftar
              </Text>
            </Pressable>
          </View>

          {mode === 'register' ? (
            <View style={styles.field}>
              <Text style={styles.label}>Nama Lengkap</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Nama Anda"
                placeholderTextColor={colors.text.muted}
                style={styles.input}
              />
            </View>
          ) : null}

          <View style={styles.field}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="nama@email.com"
              placeholderTextColor={colors.text.muted}
              keyboardType="email-address"
              autoCapitalize="none"
              style={styles.input}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Kata Sandi</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="Minimal 6 karakter"
              placeholderTextColor={colors.text.muted}
              secureTextEntry
              style={styles.input}
            />
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Button
            title={mode === 'login' ? 'Masuk Sekarang' : 'Daftar & Sinkronkan'}
            onPress={handleSubmit}
            loading={loading}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg.canvas,
  },
  content: {
    padding: spacing.screenHorizontal,
  },
  heading: {
    ...typography.h2,
    marginBottom: 6,
  },
  desc: {
    ...typography.body,
    marginBottom: 20,
  },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: colors.bg.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.button,
    padding: 4,
    marginBottom: 20,
  },
  tabBtn: {
    flex: 1,
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBtnActive: {
    backgroundColor: colors.bg.canvas,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text.muted,
  },
  tabTextActive: {
    color: colors.accent.primary,
  },
  field: {
    marginBottom: 16,
  },
  label: {
    ...typography.label,
    marginBottom: 8,
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.card,
    paddingHorizontal: 14,
    fontSize: 15,
    color: colors.text.primary,
    backgroundColor: colors.bg.canvas,
  },
  error: {
    fontSize: 13,
    color: colors.status.error,
    marginBottom: 14,
  },
});
