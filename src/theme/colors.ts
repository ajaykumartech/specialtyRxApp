/** Brand palette taken from the Specialty365 designs. */
export const colors = {
  /** Accent, matches the header gradient's start colour. */
  primary: '#682BD7',
  primaryPressed: '#5421B5',
  primarySoft: '#F1EAFC',
  primaryMuted: '#B99AEE',

  /** Every screen header: CSS linear-gradient(135deg, #682BD7, #341372), top-left to bottom-right. */
  headerGradient: ['#682BD7', '#341372'] as const,
  /** Facility filter (matches the web modal): left to right, purple until 50%, black by 90%. */
  facilityGradient: {
    colors: ['#452F69', '#452F69', '#000000'] as const,
    locations: [0, 0.5, 0.9] as const,
  },

  background: '#F7F8FB',
  surface: '#FFFFFF',
  surfaceMuted: '#F2F3F7',
  border: '#E5E7EE',

  text: '#1D2030',
  textSecondary: '#5F6577',
  textMuted: '#A1A6B4',
  textOnPrimary: '#FFFFFF',

  info: '#3B82F6',
  success: '#2E9E5B',
  danger: '#D64545',
  unreadDot: '#3B82F6',
} as const;

export const radius = { sm: 6, md: 10, lg: 14, pill: 999 } as const;
