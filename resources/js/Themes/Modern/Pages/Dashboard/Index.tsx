import { useEffect, useMemo, useRef } from 'react';
import type { ComponentType } from 'react';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import { Head, Link } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import {
    IconBox,
    IconCategory,
    IconCircleCheck,
    IconMoneybag,
    IconShoppingCart,
    IconTarget,
    IconUsers,
} from '@tabler/icons-react';
import { loadChart } from '@/Utils/charts';
import { formatCurrency, formatDate } from '@/Utils/format';
import { useTheme } from '@/Context/ThemeSwitcherContext';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Card from '@/Themes/Modern/Components/UI/Card';
import Badge from '@/Themes/Modern/Components/UI/Badge';
import { buttonStyles } from '@/Themes/Modern/Components/UI/Button';
import { cn } from '@/Components/UI/cn';

function withAlpha(color: string, alpha: number): string {
    const hex = color.match(/^#([0-9a-f]{6})$/i)?.[1];
    if (!hex) return `rgba(79, 70, 229, ${alpha})`;
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

type SetupChecklist = Record<string, boolean>;
type IconComponent = ComponentType<{ size?: number; 'aria-hidden'?: boolean | 'true' | 'false' }>;

export default function Dashboard({
    totalCategories,
    totalProducts,
    totalTransactions,
    totalCustomers,
    revenueTrend = [],
    todayTransactions,
    todaySales = 0,
    todayProfit = 0,
    monthlyTarget = 0,
    currentMonthSales = 0,
    topProducts = [],
    slowMovingProducts = [],
    recentTransactions = [],
    topCustomers = [],
    topLocations = [],
    lowStockProducts = [],
    activeShifts = [],
    setupChecklist = {},
}: {
    totalCategories: number;
    totalProducts: number;
    totalTransactions: number;
    totalCustomers: number;
    revenueTrend?: { label: string; total: number }[];
    todayTransactions: number;
    todaySales?: number;
    todayProfit?: number;
    monthlyTarget?: number;
    currentMonthSales?: number;
    topProducts?: { name: string; sku?: string; qty: number; total: number }[];
    slowMovingProducts?: { name: string; stock: number }[];
    recentTransactions?: { invoice: string; date_iso: string; customer: string; cashier: string; total: number }[];
    topCustomers?: { name: string; orders: number; total: number }[];
    topLocations?: { name: string; orders: number }[];
    lowStockProducts?: { name: string; stock: number }[];
    activeShifts?: { id: number; user?: { name?: string }; expected_cash: number; transactions_count: number }[];
    setupChecklist?: SetupChecklist;
}) {
    const { t } = useTranslation();
    const theme = useTheme();
    const activeDark = theme?.darkMode ?? false;
    const chartRef = useRef<HTMLCanvasElement | null>(null);
    const chartInstance = useRef<{ destroy: () => void } | null>(null);
    const chartData = useMemo(() => revenueTrend, [revenueTrend]);
    const targetPercent = monthlyTarget > 0 ? Math.min(100, Math.round((currentMonthSales / monthlyTarget) * 100)) : 0;

    useEffect(() => {
        let cancelled = false;

        chartInstance.current?.destroy();
        chartInstance.current = null;

        if (!chartRef.current || !chartData.length) return;

        const canvas = chartRef.current;

        const init = async () => {
            const Chart = await loadChart();
            if (cancelled) return;

            const styles = getComputedStyle(canvas);
            const accent = styles.getPropertyValue('--m-accent').trim() || '#4f46e5';
            const muted = styles.getPropertyValue('--m-muted').trim() || '#64748b';
            const border = styles.getPropertyValue('--m-border').trim() || '#e4e9f2';
            const surface = styles.getPropertyValue('--m-surface-solid').trim() || '#ffffff';
            const text = styles.getPropertyValue('--m-text').trim() || '#0f172a';

            const context = canvas.getContext('2d');
            const gradient = context.createLinearGradient(0, 0, 0, 220);
            gradient.addColorStop(0, withAlpha(accent, 0.24));
            gradient.addColorStop(1, withAlpha(accent, 0.0));

            chartInstance.current = new Chart(canvas, {
                type: 'line',
                data: {
                    labels: chartData.map((item) => item.label),
                    datasets: [
                        {
                            label: t('dashboard.chartRevenue'),
                            data: chartData.map((item) => item.total),
                            borderColor: accent,
                            backgroundColor: gradient,
                            borderWidth: 2.5,
                            fill: true,
                            tension: 0.4,
                            pointRadius: 0,
                            pointHoverRadius: 5,
                            pointHoverBackgroundColor: accent,
                            pointHoverBorderColor: surface,
                            pointHoverBorderWidth: 2,
                        },
                    ],
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    interaction: { intersect: false, mode: 'index' },
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            backgroundColor: surface,
                            titleColor: text,
                            bodyColor: muted,
                            borderColor: border,
                            borderWidth: 1,
                            padding: 12,
                            displayColors: false,
                            callbacks: {
                                label: (context) => formatCurrency(Number(context.raw)),
                            },
                        },
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            ticks: {
                                callback: (value) => formatCurrency(Number(value)),
                                color: muted,
                                font: { size: 11 },
                            },
                            grid: { color: border, drawBorder: false },
                            border: { display: false },
                        },
                        x: {
                            ticks: { color: muted, font: { size: 11 } },
                            grid: { display: false },
                            border: { display: false },
                        },
                    },
                },
            });
        };

        init();

        return () => {
            cancelled = true;
            chartInstance.current?.destroy();
            chartInstance.current = null;
        };
    }, [chartData, t, activeDark]);

    return (
        <>
            <Head title={t('dashboard.title')} />

            <div className="space-y-5">
                <div data-tour="dashboard-header">
                    <PageHeader
                        title={t('dashboard.title')}
                        description={t('dashboard.subtitle')}
                        actions={
                            <Link
                                href={route('transactions.index')}
                                className={buttonStyles({ className: 'shadow-[var(--m-shadow-soft)]' })}
                            >
                                <IconShoppingCart size={18} aria-hidden="true" />
                                {t('transactions.newTransaction')}
                            </Link>
                        }
                    />
                </div>

                <div data-tour="dashboard-stats" className="grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(16rem,1fr)]">
                    <section className="rounded-2xl bg-[#1a1a1a] p-5 text-white sm:p-6">
                        <p className="text-sm font-medium text-[#d6d2ca]">{t('dashboard.todaySales')}</p>
                        <p className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">{formatCurrency(todaySales)}</p>
                        <p className="mt-1 text-sm text-[#d6d2ca]">{t('dashboard.shiftTransactions', { count: todayTransactions })}</p>
                        <div className="mt-5 grid grid-cols-2 gap-4 border-t border-white/20 pt-4">
                            <div><p className="text-xs text-[#d6d2ca]">{t('dashboard.todayProfit')}</p><p className="mt-1 text-sm font-semibold">{formatCurrency(todayProfit)}</p></div>
                            <div><p className="text-xs text-[#d6d2ca]">{t('dashboard.todayTransactions')}</p><p className="mt-1 text-sm font-semibold">{todayTransactions}</p></div>
                        </div>
                    </section>
                    <section className="rounded-2xl border border-[var(--m-border)] bg-[var(--m-surface-solid)] p-5 sm:p-6">
                        <div className="flex items-start justify-between gap-3">
                            <div><p className="text-sm text-[var(--m-muted)]">{t('dashboard.monthlyTarget')}</p><p className="mt-3 text-2xl font-semibold tracking-tight">{targetPercent}%</p></div>
                            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--m-accent-soft)] text-[var(--m-accent-text)]"><IconTarget size={18} aria-hidden="true" /></span>
                        </div>
                        <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-[var(--m-surface-muted)]"><div className="h-full rounded-full bg-[var(--m-accent)]" style={{ width: `${targetPercent}%` }} /></div>
                        <p className="mt-3 text-xs text-[var(--m-muted)]">{formatCurrency(currentMonthSales)} / {formatCurrency(monthlyTarget)}</p>
                    </section>
                </div>

                <div className="grid gap-3 lg:grid-cols-3">
                    <div data-tour="dashboard-recent" className="lg:col-span-2">
                        <Card title={t('dashboard.recentTransactions')} description={t('dashboard.recentTransactionsHint')} bodyClassName="p-4">
                        {recentTransactions.length ? (
                            <ul className="divide-y divide-[var(--m-border)]">
                                {recentTransactions.map((transaction) => (
                                    <li key={transaction.invoice} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-medium text-[var(--m-text)]">{transaction.invoice}</p>
                                            <p className="text-xs text-[var(--m-muted)]">
                                                {formatDate(transaction.date_iso)} • {transaction.customer}
                                            </p>
                                        </div>
                                        <span className="text-sm font-semibold text-[var(--m-accent-text)]">
                                            {formatCurrency(transaction.total)}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <Empty text={t('dashboard.noTransactions')} />
                        )}
                        </Card>
                    </div>

                    <div data-tour="dashboard-lowstock">
                        <Card title={t('dashboard.lowStock')} description={t('dashboard.lowStockHint')} bodyClassName="p-4">
                        {lowStockProducts.length ? (
                            <ul className="space-y-2">
                                {lowStockProducts.map((product, index) => (
                                    <li
                                        key={`${product.name}-${index}`}
                                        className="flex items-center justify-between gap-3 rounded-xl bg-[var(--m-danger-soft)] px-3 py-2"
                                    >
                                        <span className="truncate text-sm font-medium text-[var(--m-danger)]">{product.name}</span>
                                        <span className="text-xs font-semibold text-[var(--m-danger)]">{product.stock}</span>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <Empty text={t('dashboard.stockSafe')} />
                        )}
                        </Card>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    <MiniMetric title={t('dashboard.widgets.totalCategories')} value={totalCategories} icon={IconCategory} />
                    <MiniMetric title={t('dashboard.widgets.totalProducts')} value={totalProducts} icon={IconBox} />
                    <MiniMetric title={t('dashboard.widgets.totalTransactions')} value={totalTransactions} icon={IconMoneybag} />
                    <MiniMetric title={t('dashboard.totalCustomers')} value={totalCustomers} icon={IconUsers} />
                </div>

                <SetupChecklistCard checklist={setupChecklist} />

                <div data-tour="dashboard-chart">
                    <Card
                        title={t('dashboard.revenueTrend')}
                        description={t('dashboard.revenueTrendHint')}
                        bodyClassName="p-4 pt-2"
                    >
                        {chartData.length > 0 ? (
                            <div className="h-64">
                                <canvas ref={chartRef} />
                            </div>
                        ) : (
                            <Empty text={t('dashboard.noRevenue')} />
                        )}
                    </Card>
                </div>

                <div data-tour="dashboard-widgets" className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                    <Card title={t('dashboard.activeShifts')} description={t('dashboard.activeShiftsHint')} bodyClassName="p-4">
                        {activeShifts.length ? (
                            <ul className="divide-y divide-[var(--m-border)]">
                                {activeShifts.map((shift) => (
                                    <li key={shift.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-medium text-[var(--m-text)]">
                                                {shift.user?.name ?? '-'}
                                            </p>
                                            <p className="text-xs text-[var(--m-muted)]">
                                                {t('dashboard.shiftTransactions', { count: shift.transactions_count })}
                                            </p>
                                        </div>
                                        <span className="text-xs font-semibold text-[var(--m-success)]">
                                            {formatCurrency(shift.expected_cash)}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <Empty text={t('dashboard.noActiveShifts')} />
                        )}
                    </Card>

                    <Card title={t('dashboard.topProducts')} description={t('dashboard.bestSeller')} bodyClassName="p-4">
                        {topProducts.length ? (
                            <ul className="divide-y divide-[var(--m-border)]">
                                {topProducts.slice(0, 3).map((product, index) => (
                                    <li key={`${product.name}-${index}`} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                                        <span className="min-w-0">
                                            <span className="block truncate text-sm font-medium text-[var(--m-text)]">{product.name}</span>
                                            <span className="block text-xs text-[var(--m-muted)]">SKU: {product.sku || '-'}</span>
                                        </span>
                                        <Badge tone="accent">{product.qty}x</Badge>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <Empty text={t('common.labels.noDataYet')} />
                        )}
                    </Card>

                    <Card title={t('dashboard.slowMoving')} description={t('dashboard.slowMovingHint')} bodyClassName="p-4">
                        {slowMovingProducts.length ? (
                            <ul className="divide-y divide-[var(--m-border)]">
                                {slowMovingProducts.map((product, index) => (
                                    <li key={`${product.name}-${index}`} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                                        <span className="truncate text-sm text-[var(--m-text)]">{product.name}</span>
                                        <Badge tone="warning">{product.stock}</Badge>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <Empty text={t('dashboard.allProductsSelling')} />
                        )}
                    </Card>

                    <Card title={t('dashboard.topCustomers')} description={t('dashboard.topSpender')} bodyClassName="p-4">
                        {topCustomers.length ? (
                            <ul className="divide-y divide-[var(--m-border)]">
                                {topCustomers.slice(0, 5).map((customer, index) => (
                                    <li key={`${customer.name}-${index}`} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                                        <span className="truncate text-sm text-[var(--m-text)]">{customer.name}</span>
                                        <span className="text-xs font-semibold text-[var(--m-muted)]">{customer.orders}x</span>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <Empty text={t('common.labels.noDataYet')} />
                        )}
                    </Card>

                    <Card title={t('dashboard.topLocations')} description={t('dashboard.topLocationsHint')} bodyClassName="p-4">
                        {topLocations.length ? (
                            <ul className="divide-y divide-[var(--m-border)]">
                                {topLocations.map((location, index) => (
                                    <li key={`${location.name}-${index}`} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                                        <span className="truncate text-sm text-[var(--m-text)]">{location.name}</span>
                                        <span className="text-xs font-semibold text-[var(--m-muted)]">{location.orders}x</span>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <Empty text={t('common.labels.noDataYet')} />
                        )}
                    </Card>
                </div>



            </div>
        </>
    );
}

function MiniMetric({ title, value, icon: Icon }: { title: string; value: number; icon: IconComponent }) {
    return (
        <div className="flex items-center gap-3 rounded-2xl border border-[var(--m-border)] bg-[var(--m-surface-solid)] px-4 py-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--m-surface-muted)] text-[var(--m-muted)]">
                <Icon size={16} aria-hidden="true" />
            </span>
            <div className="min-w-0">
                <p className="truncate text-xs text-[var(--m-muted)]">{title}</p>
                <p className="text-base font-semibold text-[var(--m-text)]">{value}</p>
            </div>
        </div>
    );
}

function Empty({ text }: { text: string }) {
    return <p className="py-6 text-center text-sm text-[var(--m-muted)]">{text}</p>;
}

function SetupChecklistCard({ checklist }: { checklist: SetupChecklist }) {
    const { t } = useTranslation();
    const items = [
        { key: 'store_profile', href: route('settings.store') },
        { key: 'category', href: route('categories.index') },
        { key: 'product', href: route('products.index') },
        { key: 'customer', href: route('customers.index') },
        { key: 'transaction', href: route('transactions.index') },
    ];
    const done = items.filter((item) => checklist[item.key]).length;

    if (items.length === done) return null;

    const percent = Math.round((done / items.length) * 100);

    return (
        <Card title={t('setupChecklist.title')} description={t('setupChecklist.subtitle', { done, total: items.length })} bodyClassName="p-4">
            <div className="h-1.5 overflow-hidden rounded-full bg-[var(--m-surface-muted)]">
                <div className="h-full rounded-full bg-[var(--m-accent)]" style={{ width: `${percent}%` }} />
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((item) => (
                    <Link
                        key={item.key}
                        href={item.href}
                        className={cn(
                            'flex items-center gap-2 rounded-xl px-3 py-2 text-sm transition-colors',
                            checklist[item.key]
                                ? 'bg-[var(--m-success-soft)] text-[var(--m-success)]'
                                : 'bg-[var(--m-surface-muted)] text-[var(--m-text)] hover:bg-[var(--m-accent-soft)]',
                        )}
                    >
                        <IconCircleCheck size={16} aria-hidden="true" className="shrink-0" />
                        <span className="truncate">{t(`setupChecklist.items.${item.key}`)}</span>
                    </Link>
                ))}
            </div>
        </Card>
    );
}

Dashboard.layout = (page) => <DashboardLayout children={page} />;
