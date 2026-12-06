import type { ReactNode } from 'react';
import { cn } from './cn';

const tones = {
    slate: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    primary: 'bg-primary-100 text-primary-700 dark:bg-primary-950/30 dark:text-primary-300',
    success: 'bg-success-100 text-success-700 dark:bg-success-950/30 dark:text-success-400',
    warning: 'bg-warning-100 text-warning-700 dark:bg-warning-950/30 dark:text-warning-400',
    danger: 'bg-danger-100 text-danger-700 dark:bg-danger-950/30 dark:text-danger-400',
};

export type BadgeTone = 'slate' | 'primary' | 'success' | 'warning' | 'danger';

export default function Badge({ tone = 'slate', className, children }: { tone?: BadgeTone; className?: string; children?: ReactNode }) {
    return (
        <span
            className={cn(
                'inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold',
                tones[tone] || tones.slate,
                className,
            )}
        >
            {children}
        </span>
    );
}
