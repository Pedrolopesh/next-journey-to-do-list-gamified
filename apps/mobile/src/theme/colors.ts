// Color tokens of the design system (dark theme). Source: the Figma design system, `Color` collection.
export const colors = {
  bg: {
    // face of the chosen option
    selected: '#2A2150',
    base: '#1a1a2e',
    surface: '#16213e',
    raised: '#0f3460',
    sunken: '#12122a',
  },
  brand: {
    primary: '#7c3aed',
    primaryLight: '#a78bfa',
    primaryDark: '#5b21b6',
    gold: '#f59e0b',
  },
  text: {
    primary: '#f1f5f9',
    secondary: '#94a3b8',
    muted: '#94a3b8',
    onPrimary: '#ffffff',
  },
  border: {
    subtle: '#1e293b',
    strong: '#334155',
  },
  // Achievement classes (badge frame): bronze, silver, gold and diamond
  tier: {
    bronze: '#cd7f32',
    silver: '#cbd5e1',
    gold: '#facc15',
    diamond: '#67e8f9',
  },
  status: {
    success: '#10b981',
    // face behind white content (check, success toast): white needs the darker green (5.5:1)
    successFill: '#047857',
    warning: '#f59e0b',
    danger: '#ef4444',
    // face of a destructive button or error toast: white text needs the darker red
    dangerFill: '#dc2626',
    info: '#3b82f6',
  },
} as const;
