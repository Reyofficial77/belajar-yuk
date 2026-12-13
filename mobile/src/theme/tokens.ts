/**
 * Token Desain Soft-Flat Light Mode — Belajar Yuk!
 * Mengacu langsung pada DESIGN.md (60-30-10, 0 gradient, 0 shadow).
 */

export const colors = {
  bg: {
    canvas: '#FFFFFF',
    surface: '#F8FAFC',
  },
  text: {
    primary: '#0F172A',
    secondary: '#475569',
    muted: '#64748B',
    disabled: '#94A3B8',
    inverse: '#FFFFFF',
  },
  border: {
    default: '#E2E8F0',
    accent: '#2563EB',
    error: '#DC2626',
  },
  accent: {
    primary: '#2563EB',
    pressed: '#1D4ED8',
    soft: '#EFF6FF',
  },
  status: {
    success: '#16A34A',
    successBg: '#DCFCE7',
    error: '#DC2626',
    errorBg: '#FEE2E2',
  },
  avatar: {
    backdrop: '#F1F5F9',
    skin: '#F6C6A5',
    hair: '#1E293B',
    shirtPrimary: '#BFDBFE',
    shirtAlt: '#DBEAFE',
    hijab: '#FFFFFF',
    hijabStroke: '#CBD5E1',
    mouth: '#9A3412',
  },
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  screenHorizontal: 20,
  section: 24,
  xl: 32,
} as const;

export const radius = {
  button: 10,
  card: 12,
  pill: 999,
} as const;

export const iconSize = {
  xs: 14,
  sm: 16,
  md: 20,
  lg: 24,
} as const;

export const touchTarget = {
  min: 48,
  hitSlop: { top: 8, bottom: 8, left: 8, right: 8 },
} as const;

export const layout = {
  maxContentWidth: 680,
} as const;

export const typography = {
  h1: {
    fontSize: 24,
    lineHeight: 32,
    fontWeight: '700' as const,
    color: colors.text.primary,
  },
  h2: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: '700' as const,
    color: colors.text.primary,
  },
  h3: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '600' as const,
    color: colors.text.primary,
  },
  body: {
    fontSize: 15,
    lineHeight: 24,
    fontWeight: '400' as const,
    color: colors.text.secondary,
  },
  label: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600' as const,
    color: colors.text.primary,
  },
  caption: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500' as const,
    color: colors.text.muted,
  },
} as const;

/** Wajib 0 bayangan sesuai prinsip Zero Shadow pada DESIGN.md */
export const flatStyle = {
  elevation: 0,
  shadowOpacity: 0,
  shadowRadius: 0,
  shadowOffset: { width: 0, height: 0 },
} as const;
