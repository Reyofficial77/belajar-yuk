import React, { useRef, useState } from 'react';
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
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../components/Button';
import { FormInput } from '../components/FormInput';
import { Header } from '../components/Header';
import { useUser } from '../context/UserContext';
import type { RootStackParamList } from '../navigation/types';
import { apiLogin, apiRegister } from '../services/api';
import { colors, iconSize, layout, radius, spacing, typography } from '../theme/tokens';

type Props = NativeStackScreenProps<RootStackParamList, 'Auth'>;

export const AuthScreen: React.FC<Props> = ({ navigation, route }) => {
  const { profile, setAuthenticatedSession } = useUser();
  const [mode, setMode] = useState<'login' | 'register'>(route.params?.mode ?? 'login');
  const [name, setName] = useState(profile?.name ?? '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);

  const handleSubmit = async () => {
    if (!email.trim() || !password) {
      setError('Email dan kata sandi wajib diisi.');
      return;
    }
    if (mode === 'register' && password.length < 6) {
      setError('Kata sandi minimal 6 karakter.');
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
          <View style={styles.inner}>
            <Text style={styles.heading}>
              {mode === 'login' ? 'Sinkronkan Progres Belajar' : 'Buat Akun Belajar Yuk!'}
            </Text>
            <Text style={styles.desc}>
              Login bersifat opsional. Dengan akun, progres kuis dan bookmark Anda
              tersinkronisasi aman melalui server saat online.
            </Text>

            <View accessibilityRole="tablist" style={styles.tabRow}>
              <Pressable
                onPress={() => {
                  setMode('login');
                  setError(null);
                }}
                accessibilityRole="tab"
                accessibilityLabel="Masuk"
                accessibilityState={{ selected: mode === 'login' }}
                style={({ pressed }) => [
                  styles.tabBtn,
                  mode === 'login' && styles.tabBtnActive,
                  pressed && mode !== 'login' && styles.tabBtnPressed,
                ]}
              >
                <Text style={[styles.tabText, mode === 'login' && styles.tabTextActive]}>
                  Masuk
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setMode('register');
                  setError(null);
                }}
                accessibilityRole="tab"
                accessibilityLabel="Daftar"
                accessibilityState={{ selected: mode === 'register' }}
                style={({ pressed }) => [
                  styles.tabBtn,
                  mode === 'register' && styles.tabBtnActive,
                  pressed && mode !== 'register' && styles.tabBtnPressed,
                ]}
              >
                <Text style={[styles.tabText, mode === 'register' && styles.tabTextActive]}>
                  Daftar
                </Text>
              </Pressable>
            </View>

            {mode === 'register' ? (
              <FormInput
                label="Nama Lengkap"
                value={name}
                onChangeText={setName}
                placeholder="Nama Anda"
                returnKeyType="next"
                onSubmitEditing={() => emailRef.current?.focus()}
                leftIcon="person-outline"
              />
            ) : null}

            <FormInput
              ref={emailRef}
              label="Email"
              value={email}
              onChangeText={(t) => {
                setEmail(t);
                if (error) setError(null);
              }}
              placeholder="nama@email.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
              leftIcon="mail-outline"
            />

            <FormInput
              ref={passwordRef}
              label="Kata Sandi"
              value={password}
              onChangeText={(t) => {
                setPassword(t);
                if (error) setError(null);
              }}
              placeholder="Minimal 6 karakter"
              isPassword
              autoComplete="password"
              textContentType="password"
              returnKeyType="done"
              onSubmitEditing={handleSubmit}
              leftIcon="lock-closed-outline"
            />

            {error ? (
              <View accessibilityRole="alert" style={styles.errorBanner}>
                <Ionicons name="alert-circle" size={iconSize.sm} color={colors.status.error} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <Button
              title={mode === 'login' ? 'Masuk Sekarang' : 'Daftar & Sinkronkan'}
              onPress={handleSubmit}
              loading={loading}
            />
          </View>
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
    paddingBottom: 36,
  },
  inner: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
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
    minHeight: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBtnPressed: {
    backgroundColor: colors.accent.soft,
  },
  tabBtnActive: {
    backgroundColor: colors.bg.canvas,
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
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: spacing.md,
    borderRadius: radius.button,
    backgroundColor: colors.status.errorBg,
    marginBottom: 14,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    color: colors.status.error,
  },
});
