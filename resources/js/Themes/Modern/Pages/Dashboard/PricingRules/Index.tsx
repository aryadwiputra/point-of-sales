import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import type { PricingRuleEntity, AuditLogEntity, Paginated } from '@/Types';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import { IconButton, buttonStyles } from '@/Themes/Modern/Components/UI/Button';
import ConfirmDialog from '@/Themes/Modern/Components/UI/ConfirmDialog';
import { Field, Input } from '@/Themes/Modern/Components/UI/Field';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Card from '@/Themes/Modern/Components/UI/Card';
import Table from '@/Themes/Modern/Components/UI/Table';
import Badge from '@/Themes/Modern/Components/UI/Badge';
import Select from '@/Themes/Modern/Components/UI/Select';
import Pagination from '@/Themes/Modern/Components/UI/Pagination';
import {
    IconChartInfographic,
    IconCirclePlus,
    IconPencil,
    IconTrash,
} from '@tabler/icons-react';
import { useAuthorization } from '@/Utils/authorization';
import toast from 'react-hot-toast';
import { formatCurrency, formatDateTime } from '@/Utils/format';
import { useTranslation } from 'react-i18next';

const RULE_STATUS_KEYS = {
    active: 'pricingRules.statusActiveLower',
    scheduled: 'pricingRules.statusScheduledLower',
    expired: 'pricingRules.statusExpiredLower',
    inactive: 'pricingRules.statusInactiveLower',
};

const discountLabel = (rule, t) => {
    if (rule.kind === 'bundle_price') {
        return `Bundle ${formatCurrency(rule.discount_value)}`;
    }

    if (rule.kind === 'buy_x_get_y') {
        return t('pricingRules.itemRuleCount', { count: rule.buy_get_items_count || 0 });
    }

    if (rule.discount_type === 'percentage') {
        return `${Number(rule.discount_value)}%`;
    }

    if (rule.discount_type === 'fixed_price') {
        return t('pricingRules.fixedPriceLabel', {
            amount: formatCurrency(rule.discount_value),
        });
    }

    return t('pricingRules.cutLabel', {
        amount: formatCurrency(rule.discount_value),
    });
};

const targetLabel = (rule, t) => {
    if (rule.target_type === 'product') return rule.product?.title || t('pricingRules.product');
    if (rule.target_type === 'category') {
        return rule.category?.name || t('pricingRules.category');
    }

    return t('pricingRules.allProducts');
};

const customerScopeLabel = (scope, t) => {
    if (scope === 'walk_in') return t('common.labels.generalCustomer');
    if (scope === 'registered') return t('customers.title');
    if (scope === 'member') return t('common.labels.member');
    return t('common.labels.all');
};

const kindLabel = (kind, t) => {
    if (kind === 'qty_break') return t('pricingRules.kindWholesale');
    if (kind === 'bundle_price') return t('pricingRules.kindBundle');
    if (kind === 'buy_x_get_y') return 'BXGY';
    return t('pricingRules.kindStandard');
};

const statusTone = (status) => {
    if (status === 'active') return 'success';
    if (status === 'scheduled') return 'warning';
    return 'neutral';
};

export default function Index({
    rules,
    filters,
    summary = {},
    recentAudits = [],
}: {
    rules: Paginated<PricingRuleEntity>;
    filters: Record<string, string>;
    summary?: { active?: number; scheduled?: number; expired?: number; inactive?: number };
    recentAudits?: AuditLogEntity[];
}) {
    const { t } = useTranslation();
    const { can } = useAuthorization();
    const [confirming, setConfirming] = useState(null);
    const hasData = rules.data.length > 0;

    const handleFilterChange = (key, value) => {
        router.get(
            route('pricing-rules.index'),
            { ...filters, [key]: value },
            { preserveState: true, replace: true },
        );
    };

    const handleDelete = () => {
        router.delete(route('pricing-rules.destroy', confirming.id));
        toast.success(t('pricingRules.deleted'));
        setConfirming(null);
    };

    return (
        <>
            <Head title={t('pricingRules.pageTitle')} />

            <div className="w-full">
                <PageHeader
                    className="mb-6"
                    title={t('pricingRules.pageTitle')}
                    description={t('pricingRules.subtitle')}
                    actions={
                        can('pricing-rules-create') && (
                            <Link
                                href={route('pricing-rules.create')}
                                className={buttonStyles({ className: 'shadow-[var(--m-shadow-soft)]' })}
                            >
                                <IconCirclePlus size={18} aria-hidden="true" />
                                {t('pricingRules.createRule')}
                            </Link>
                        )
                    }
                />

                <div className="mb-4 grid gap-3 md:grid-cols-4">
                    {[
                        { label: t('pricingRules.statusActive'), value: summary.active || 0 },
                        { label: t('pricingRules.statusScheduled'), value: summary.scheduled || 0 },
                        { label: t('pricingRules.statusExpired'), value: summary.expired || 0 },
                        { label: t('pricingRules.statusInactive'), value: summary.inactive || 0 },
                    ].map((item) => (
                        <Card key={item.label} bodyClassName="p-4">
                            <p className="text-xs uppercase tracking-wide text-[var(--m-muted)]">{item.label}</p>
                            <p className="mt-2 text-2xl font-bold text-[var(--m-text)]">{item.value}</p>
                        </Card>
                    ))}
                </div>

                <Card bodyClassName="p-4">
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
                        <div className="md:col-span-2">
                            <Field label={t('pricingRules.searchRule')}>
                                <Input
                                    type="search"
                                    value={filters.search || ''}
                                    onChange={(event) => handleFilterChange('search', event.target.value)}
                                    placeholder={t('pricingRules.searchRulePlaceholder')}
                                />
                            </Field>
                        </div>
                        <Field label={t('common.labels.status')}>
                            <Select
                                value={filters.status || ''}
                                onChange={(event) => handleFilterChange('status', event.target.value)}
                            >
                                <option value="">{t('common.labels.allStatus')}</option>
                                <option value="active">{t('common.labels.active')}</option>
                                <option value="inactive">{t('common.labels.inactive')}</option>
                            </Select>
                        </Field>
                        <Field label={t('crmReminders.target')}>
                            <Select
                                value={filters.target_type || ''}
                                onChange={(event) => handleFilterChange('target_type', event.target.value)}
                            >
                                <option value="">{t('pricingRules.allTargets')}</option>
                                <option value="all">{t('pricingRules.allProducts')}</option>
                                <option value="product">{t('products.title')}</option>
                                <option value="category">{t('common.labels.category')}</option>
                            </Select>
                        </Field>
                        <Field label={t('pricingRules.kind')}>
                            <Select
                                value={filters.kind || ''}
                                onChange={(event) => handleFilterChange('kind', event.target.value)}
                            >
                                <option value="">{t('pricingRules.allKinds')}</option>
                                <option value="standard_discount">{t('pricingRules.kindStandard')}</option>
                                <option value="qty_break">{t('pricingRules.kindWholesale')}</option>
                                <option value="bundle_price">{t('pricingRules.kindBundle')}</option>
                                <option value="buy_x_get_y">{t('pricingRules.kindBxgy')}</option>
                            </Select>
                        </Field>
                    </div>
                </Card>

                <Card title={t('pricingRules.listTitle')} className="mt-4" bodyClassName="!p-0">
                    <Table>
                        <Table.Thead>
                            <Table.Tr>
                                <Table.Th>{t('pricingRules.rule')}</Table.Th>
                                <Table.Th>{t('crmReminders.target')}</Table.Th>
                                <Table.Th>{t('pricingRules.scope')}</Table.Th>
                                <Table.Th>{t('pricingRules.kind')}</Table.Th>
                                <Table.Th>{t('common.labels.discount')}</Table.Th>
                                <Table.Th>{t('pricingRules.priority')}</Table.Th>
                                <Table.Th>{t('common.labels.status')}</Table.Th>
                                <Table.Th className="w-28 text-center">{t('common.labels.action')}</Table.Th>
                            </Table.Tr>
                        </Table.Thead>
                        <Table.Tbody>
                            {hasData ? (
                                rules.data.map((rule) => (
                                    <Table.Tr key={rule.id}>
                                        <Table.Td>
                                            <div className="flex items-start gap-3">
                                                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--m-accent-soft)] text-[var(--m-accent-text)]">
                                                    <IconChartInfographic size={18} aria-hidden="true" />
                                                </div>
                                                <div>
                                                    <p className="font-semibold text-[var(--m-text)]">{rule.name}</p>
                                                    <p className="text-xs text-[var(--m-muted)]">
                                                        {rule.starts_at
                                                            ? formatDateTime(rule.starts_at, { dateStyle: 'medium', timeStyle: 'short' })
                                                            : t('pricingRules.noStartSchedule')}
                                                    </p>
                                                </div>
                                            </div>
                                        </Table.Td>
                                        <Table.Td>{targetLabel(rule, t)}</Table.Td>
                                        <Table.Td>{customerScopeLabel(rule.customer_scope, t)}</Table.Td>
                                        <Table.Td>
                                            <Badge tone="neutral">{kindLabel(rule.kind, t)}</Badge>
                                        </Table.Td>
                                        <Table.Td>{discountLabel(rule, t)}</Table.Td>
                                        <Table.Td>{rule.priority}</Table.Td>
                                        <Table.Td>
                                            <Badge tone={statusTone(rule.status_label)}>
                                                {t(RULE_STATUS_KEYS[rule.status_label] ?? 'pricingRules.statusInactiveLower')}
                                            </Badge>
                                        </Table.Td>
                                        <Table.Td className="text-center">
                                            <div className="flex items-center justify-center gap-2">
                                                {can('pricing-rules-update') && (
                                                    <Link
                                                        href={route('pricing-rules.edit', rule.id)}
                                                        aria-label={t('common.a11y.editName', { name: rule.name })}
                                                        className={buttonStyles({ size: 'sm', iconOnly: true, variant: 'secondary' })}
                                                    >
                                                        <IconPencil size={16} aria-hidden="true" />
                                                    </Link>
                                                )}
                                                {can('pricing-rules-delete') && (
                                                    <IconButton
                                                        label={t('common.a11y.deleteName', { name: rule.name })}
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => setConfirming(rule)}
                                                    >
                                                        <IconTrash size={16} aria-hidden="true" />
                                                    </IconButton>
                                                )}
                                            </div>
                                        </Table.Td>
                                    </Table.Tr>
                                ))
                            ) : (
                                <Table.Td colSpan={8}>
                                    <div className="flex min-h-40 items-center justify-center px-6 py-10 text-center">
                                        <div>
                                            <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--m-surface-muted)]">
                                                <IconChartInfographic size={28} aria-hidden="true" className="text-[var(--m-faint)]" />
                                            </div>
                                            <p className="text-sm text-[var(--m-muted)]">{t('pricingRules.empty')}</p>
                                        </div>
                                    </div>
                                </Table.Td>
                            )}
                        </Table.Tbody>
                    </Table>
                </Card>

                {rules.last_page > 1 && (
                    <div className="mt-4">
                        <Pagination links={rules.links} perPage={rules.per_page} />
                    </div>
                )}

                {recentAudits.length > 0 && (
                    <Card title={t('pricingRules.recentActivity')} className="mt-6">
                        <div className="space-y-3">
                            {recentAudits.map((audit) => (
                                <div
                                    key={audit.id}
                                    className="flex items-center justify-between rounded-xl border border-[var(--m-border)] px-4 py-3 text-sm"
                                >
                                    <div>
                                        <p className="font-medium text-[var(--m-text)]">{audit.description}</p>
                                        <p className="text-xs text-[var(--m-muted)]">{audit.event}</p>
                                    </div>
                                    <span className="text-xs text-[var(--m-muted)]">
                                        {formatDateTime(audit.created_at, { dateStyle: 'medium', timeStyle: 'short' })}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </Card>
                )}
            </div>

            <ConfirmDialog
                open={Boolean(confirming)}
                onClose={() => setConfirming(null)}
                onConfirm={handleDelete}
                title={t('pricingRules.deleteTitle')}
                description={t('pricingRules.deleteDescription', { name: confirming?.name })}
            />
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;