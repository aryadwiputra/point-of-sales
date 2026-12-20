import type { ReactNode } from 'react';
import type { IconProps } from '@tabler/icons-react';
import Card from './Card';

type Tone = 'slate' | 'primary' | 'success' | 'warning' | 'danger';

const tones: Record<Tone, string> = {
    slate: 'bg-[var(--m-surface-muted)] text-[var(--m-muted)]',
    primary: 'bg-[var(--m-accent-soft)] text-[var(--m-accent-text)]',
    success: 'bg-[var(--m-success-soft)] text-[var(--m-success)]',
    warning: 'bg-[var(--m-warning-soft)] text-[var(--m-warning)]',
    danger: 'bg-[var(--m-danger-soft)] text-[var(--m-danger)]',
};

export type StatCardProps = {
    title?: ReactNode;
    value?: ReactNode;
    subtitle?: ReactNode;
    icon?: React.ComponentType<IconProps>;
    tone?: Tone;
    className?: string;
};

export default function StatCard({
    title,
    value,
    subtitle,
    icon: Icon,
    tone = 'slate',
    className,
}: StatCardProps) {
    return (
        <Card className={className} bodyClassName="flex items-start justify-between gap-3 p-4">
            <div className="min-w-0">
                {title ? (
                    <p className="text-xs font-semibold uppercase tracking-wide text-[var(--m-muted)]">{title}</p>
                ) : null}
                {value !== undefined ? (
                    <p className="mt-2 truncate text-xl font-semibold text-[var(--m-text)] sm:text-2xl">{value}</p>
                ) : null}
                {subtitle ? <p className="mt-1 text-xs text-[var(--m-muted)]">{subtitle}</p> : null}
            </div>
            {Icon ? (
                <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tones[tone] ?? tones.slate}`}
                >
                    <Icon size={20} aria-hidden="true" />
                </span>
            ) : null}
        </Card>
    );
}