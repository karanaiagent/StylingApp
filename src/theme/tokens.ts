/**
 * StyleMuse design tokens from Figma variables (taupe theme).
 * Screen frame: 393 × 852 (iPhone 15/16).
 */
export const colors = {
  primary: '#6F6259',
  primaryPressed: '#5C524A',
  textPrimary: '#272421',
  textSecondary: '#756D67',
  border: '#DDD5CD',
  borderFocused: '#6F6259',
  borderError: '#C45C4A',
  error: '#C45C4A',
  ctaText: '#FFFFFF',
  background: '#FFFFFF',
  backgroundMuted: '#F7F4F1',
  cream: '#F3EEE7',
  placeholder: '#A39B94',
  gold: '#C4A574',
  goldMuted: '#DDD5CD',
  divider: '#E8E2DB',
  overlay: 'rgba(39, 36, 33, 0.35)',
  dimOverlay: 'rgba(0, 0, 0, 0.35)',
  successBg: '#6F6259',
} as const;

export const fonts = {
  heading: 'CormorantGaramond_600SemiBold',
  headingItalic: 'CormorantGaramond_600SemiBold_Italic',
  cta: 'CormorantGaramond_600SemiBold',
  body: 'Manrope_400Regular',
  bodySemiBold: 'Manrope_600SemiBold',
  fieldTitle: 'Manrope_600SemiBold',
  caption: 'Manrope_400Regular',
  logoStyle: 'Manrope_600SemiBold',
  logoMuse: 'CormorantGaramond_600SemiBold_Italic',
} as const;

export const typography = {
  h1: { fontFamily: fonts.heading, fontSize: 32, lineHeight: 38, color: colors.textPrimary },
  h2: { fontFamily: fonts.heading, fontSize: 28, lineHeight: 34, color: colors.textPrimary },
  title: { fontFamily: fonts.heading, fontSize: 24, lineHeight: 30, color: colors.textPrimary },
  cta: { fontFamily: fonts.cta, fontSize: 16, lineHeight: 22, color: colors.ctaText },
  ctaSecondary: { fontFamily: fonts.cta, fontSize: 14, lineHeight: 20, color: colors.textPrimary },
  body: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  bodyPrimary: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.textPrimary },
  fieldTitle: {
    fontFamily: fonts.fieldTitle,
    fontSize: 13,
    lineHeight: 16,
    letterSpacing: 0.5,
    color: colors.textPrimary,
    textTransform: 'uppercase' as const,
  },
  caption: { fontFamily: fonts.caption, fontSize: 12, lineHeight: 16, color: colors.textSecondary },
  link: { fontFamily: fonts.bodySemiBold, fontSize: 14, lineHeight: 20, color: colors.textPrimary },
  eyebrow: {
    fontFamily: fonts.fieldTitle,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 1.2,
    color: colors.gold,
    textTransform: 'uppercase' as const,
  },
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  screen: 24,
  bottomCta: 24,
} as const;

export const radii = {
  input: 12,
  button: 12,
  card: 16,
  photo: 20,
  pill: 999,
  successIcon: 36,
} as const;

export const sizes = {
  inputHeight: 52,
  buttonHeight: 52,
  otpBox: 48,
  successIcon: 72,
  headerHit: 44,
  screenWidth: 393,
  screenHeight: 852,
} as const;
