import { Head, Link, usePage } from '@inertiajs/react';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Card from '@/Themes/Modern/Components/UI/Card';
import {
    IconShoppingCart,
    IconUsers,
    IconFileInvoice,
    IconCurrencyDollar,
    IconBuildingWarehouse,
    IconChartArrowsVertical,
} from '@tabler/icons-react';
import hasAnyPermission from '@/Utils/Permission';
import { useTranslation } from 'react-i18next';

const cards = [
    {
        titleKey: 'access.transactions',
        descKey: 'access.transactionsDesc',
        icon: <IconShoppingCart size={22} aria-hidden="true" />,
        route: 'transactions.index',
        perms: ['transactions-access'],
    },
    {
        titleKey: 'customers.title',
        descKey: 'access.customersDesc',
        icon: <IconUsers size={22} aria-hidden="true" />,
        route: 'customers.index',
        perms: ['customers-access'],
    },
    {
        titleKey: 'receivables.title',
        descKey: 'access.receivablesDesc',
        icon: <IconFileInvoice size={22} aria-hidden="true" />,
        route: 'receivables.index',
        perms: ['receivables-access'],
    },
    {
        titleKey: 'access.payables',
        descKey: 'access.payablesDesc',
        icon: <IconCurrencyDollar size={22} aria-hidden="true" />,
        route: 'payables.index',
        perms: ['payables-access'],
    },
    {
        titleKey: 'suppliers.title',
        descKey: 'access.suppliersDesc',
        icon: <IconBuildingWarehouse size={22} aria-hidden="true" />,
        route: 'suppliers.index',
        perms: ['suppliers-access'],
    },
    {
        titleKey: 'access.reports',
        descKey: 'access.reportsDesc',
        icon: <IconChartArrowsVertical size={22} aria-hidden="true" />,
        route: 'reports.sales.index',
        perms: ['reports-access'],
    },
];

function AccessPage() {
    const { t } = useTranslation();
    const { auth } = usePage().props;

    const visibleCards = cards.filter((card) =>
        hasAnyPermission(card.perms, auth?.permissions, auth),
    );

    return (
        <>
            <Head title={t('access.title')} />
            <div className="space-y-6">
                <PageHeader
                    title={t('access.selectAccess')}
                    description={t('access.description')}
                />

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {visibleCards.length ? (
                        visibleCards.map((card) => (
                            <Link
                                key={t(card.titleKey)}
                                href={route(card.route)}
                                className="group flex items-start gap-3 rounded-2xl border border-[var(--m-border)] bg-[var(--m-surface-solid)] p-4 shadow-[var(--m-shadow-soft)] transition-colors hover:border-[var(--m-accent)]"
                            >
                                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--m-accent-soft)] text-[var(--m-accent-text)]">
                                    {card.icon}
                                </div>
                                <div className="space-y-1">
                                    <h3 className="font-semibold text-[var(--m-text)]">{t(card.titleKey)}</h3>
                                    <p className="text-sm text-[var(--m-muted)]">{t(card.descKey)}</p>
                                </div>
                            </Link>
                        ))
                    ) : (
                        <Card bodyClassName="p-4">
                            <div className="text-sm text-[var(--m-muted)]">{t('access.noAccess')}</div>
                        </Card>
                    )}
                </div>
            </div>
        </>
    );
}

AccessPage.layout = (page) => <DashboardLayout children={page} />;

export default AccessPage;