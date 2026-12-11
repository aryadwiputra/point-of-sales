import type { ReactNode } from 'react';
import { cn } from '@/Components/UI/cn';

type Tone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger';

const tones: Record<Tone, string> = {
    neutral: 'bg-[var(--m-surface-muted)] text-[var(--m-muted)]',
    accent: 'bg-[var(--m-accent-soft)] text-[var(--m-accent-text)]',
    success: 'bg-[var(--m-success-soft)] text-[var(--m-success)]',
    warning: 'bg-[var(--m-warning-soft)] text-[var(--m-warning)]',
    danger: 'bg-[var(--m-danger-soft)] text-[var(--m-danger)]',
};

export default function Badge({
    children,
    tone = 'neutral',
    className,
}: {
    children: ReactNode;
    tone?: Tone;
    className?: string;
}) {
    return (
        <span
            className={cn(
                'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold',
                tones[tone],
                className,
            )}
        >
            {children}
        </span>
    );
}
