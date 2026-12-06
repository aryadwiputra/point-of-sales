import type { ReactNode } from 'react';
import type { IconProps } from '@tabler/icons-react';
import { cn } from './cn';
import Card from './Card';

const tones = {
    slate: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    primary: 'bg-primary-50 text-primary-600 dark:bg-primary-950/40 dark:text-primary-300',
    success: 'bg-success-50 text-success-600 dark:bg-success-950/40 dark:text-success-300',
    warning: 'bg-warning-50 text-warning-600 dark:bg-warning-950/40 dark:text-warning-300',
    danger: 'bg-danger-50 text-danger-600 dark:bg-danger-950/40 dark:text-danger-300',
};

type StatCardTone = keyof typeof tones;

export default function StatCard({ title, value, subtitle, icon: Icon, tone = 'primary', trend, className }: { title?: ReactNode; value?: ReactNode; subtitle?: ReactNode; icon?: React.ComponentType<IconProps>; tone?: StatCardTone; trend?: ReactNode; className?: string }) {
    return (
        <Card className={className}>
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</p>
                    <p className="mt-1 truncate text-2xl font-semibold text-slate-900 dark:text-slate-100">{value}</p>
                    {subtitle ? <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p> : null}
                </div>
                {Icon ? (
                    <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-lg', tones[tone] ?? tones.primary)}>
                        <Icon size={20} aria-hidden="true" />
                    </span>
                ) : null}
            </div>
            {trend ? <div className="mt-3">{trend}</div> : null}
        </Card>
    );
}