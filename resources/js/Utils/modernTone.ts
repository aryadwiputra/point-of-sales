type ModernTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger';

const toneMap: Record<string, ModernTone> = {
    slate: 'neutral',
    primary: 'accent',
    success: 'success',
    warning: 'warning',
    danger: 'danger',
    neutral: 'neutral',
    accent: 'accent',
};

/** Map a classic BadgeTone from `Utils/status` onto the modern Badge tone set. */
export const modernTone = (tone: string): ModernTone => toneMap[tone] ?? 'neutral';