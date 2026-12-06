import type { ReactNode } from 'react';
import type { IconProps } from '@tabler/icons-react';
import { IconArrowDownRight, IconArrowUpRight } from '@tabler/icons-react';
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

export type StatCardProps = {
    title?: ReactNode;
    value?: ReactNode;
    subtitle?: ReactNode;
    icon?: React.ComponentType<IconProps>;
    /** Flat tile tone (default) or gradient card. */
    tone?: StatCardTone;
    /** Gradient classes for `variant="gradient"`, e.g. `"from-primary-500 to-primary-700"`. */
    gradient?: string;
    /** `"up"` or `"down"` arrow prefix on the subtitle (gradient variant only). */
    trend?: 'up' | 'down';
    /** Arbitrary node rendered under the value (flat variant). */
    trendNode?: ReactNode;
    /** Progress bar: `{ current, target }` rendered under the value (gradient variant). */
    progress?: { current: number; target: number };
    className?: string;
};

export default function StatCard({
    title,
    value,
    subtitle,
    icon: Icon,
    tone = 'primary',
    gradient,
    trend,
    trendNode,
    progress,
    className,
}: StatCardProps) {
    if (gradient) {
        const percentage = progress && progress.target > 0 ? Math.min((progress.current / progress.target) * 100, 100) : null;
        const isAchieved = percentage !== null && percentage >= 100;

        return (
            <div
                className={cn(
                    'relative overflow-hidden rounded-2xl p-5 bg-gradient-to-br text-white shadow-lg',
                    gradient,
                    className,
                )}
            >
                {Icon ? (
                    <div className="absolute top-0 right-0 w-32 h-32 opacity-20">
                        <Icon size={128} strokeWidth={0.5} className="transform translate-x-8 -translate-y-8" aria-hidden="true" />
                    </div>
                ) : null}

                <div className="relative z-10">
                    <div className="flex items-center gap-2 mb-3">
                        {Icon ? (
                            <div className="p-2 rounded-xl bg-white/20">
                                <Icon size={20} strokeWidth={1.5} aria-hidden="true" />
                            </div>
                        ) : null}
                        <span className="text-sm font-medium opacity-90">{title}</span>
                    </div>

                    {percentage !== null ? (
                        <>
                            <p className="text-2xl font-bold">{percentage.toFixed(0)}%</p>
                            <div className="mt-3 w-full h-2 bg-white/30 rounded-full overflow-hidden">
                                <div
                                    className={cn('h-full rounded-full transition-all duration-500', isAchieved ? 'bg-success-400' : 'bg-white')}
                                    style={{ width: `${percentage}%` }}
                                />
                            </div>
                            {subtitle ? (
                                <p className="mt-2 text-xs opacity-80">{subtitle}</p>
                            ) : null}
                        </>
                    ) : (
                        <>
                            <p className="text-3xl font-bold">{value}</p>
                            {subtitle ? (
                                <p className="mt-2 text-sm opacity-80 flex items-center gap-1">
                                    {trend === 'up' ? <IconArrowUpRight size={14} aria-hidden="true" /> : null}
                                    {trend === 'down' ? <IconArrowDownRight size={14} aria-hidden="true" /> : null}
                                    {subtitle}
                                </p>
                            ) : null}
                        </>
                    )}
                </div>
            </div>
        );
    }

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
            {trendNode ? <div className="mt-3">{trendNode}</div> : null}
        </Card>
    );
}