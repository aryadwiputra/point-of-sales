import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import { Head, Link, router } from '@inertiajs/react';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Card from '@/Themes/Modern/Components/UI/Card';
import Table from '@/Themes/Modern/Components/UI/Table';
import Badge from '@/Themes/Modern/Components/UI/Badge';
import { buttonStyles } from '@/Themes/Modern/Components/UI/Button';
import StatCard from '@/Themes/Modern/Components/UI/StatCard';
import EmptyState from '@/Themes/Modern/Components/UI/EmptyState';
import Pagination from '@/Themes/Modern/Components/UI/Pagination';
import SearchInput from '@/Themes/Modern/Components/UI/SearchInput';
import { Field } from '@/Themes/Modern/Components/UI/Field';
import Select from '@/Themes/Modern/Components/UI/Select';
import { IconCirclePlus, IconCrown, IconFileSearch, IconPencil, IconUsers } from '@tabler/icons-react';
import { formatCurrency, formatDate } from '@/Utils/format';
import { useTranslation } from 'react-i18next';

export default function Index({ members, filters, tierOptions, summary }) {
    const { t } = useTranslation();

    const handleFilterChange = (key, value) => {
        router.get(route('members.index'), { ...filters, [key]: value }, { preserveState: true, replace: true });
    };

    const summaryCards = [
        {
            label: t('members.totalMember'),
            value: summary?.total_members || 0,
            helper: t('members.totalMemberHelper'),
            icon: IconUsers,
        },
        {
            label: t('members.active'),
            value: summary?.active_members || 0,
            helper: t('members.activeHelper'),
            icon: IconCirclePlus,
        },
        {
            label: t('members.omzet'),
            value: formatCurrency(summary?.member_revenue || 0),
            helper: t('members.omzetHelper'),
            icon: IconCrown,
        },
        {
            label: t('members.repeatRate'),
            value: `${summary?.repeat_rate || 0}%`,
            helper: summary?.top_member?.name ? t('members.topMember', { name: summary.top_member.name }) : t('members.noTopMember'),
            icon: IconFileSearch,
        },
    ];

    return (
        <>
            <Head title={t('members.title')} />

            <div className="w-full">
                <PageHeader
                    className="mb-6"
                    title={t('members.title')}
                    description={t('members.description')}
                    actions={
                        <Link href={route('members.create')} className={buttonStyles({ variant: 'primary' })}>
                            <IconCirclePlus size={18} aria-hidden="true" />
                            {t('members.register')}
                        </Link>
                    }
                />

                <Card bodyClassName="p-4" className="mb-4">
                    <div className="flex flex-col gap-3 md:flex-row md:items-end">
                        <div className="w-full md:max-w-md">
                            <SearchInput
                                value={filters?.search || ''}
                                onChange={(event) => handleFilterChange('search', event.target.value)}
                                label={t('members.searchLabel')}
                                placeholder={t('members.searchPlaceholder')}
                            />
                        </div>

                        <Field label={t('members.tier')} className="w-full md:w-48">
                            <Select
                                value={filters?.tier || ''}
                                onChange={(event) => handleFilterChange('tier', event.target.value)}
                                className="h-11"
                            >
                                <option value="">{t('members.allTiers')}</option>
                                {tierOptions.map((tier) => (
                                    <option key={tier.value} value={tier.value}>
                                        {tier.label}
                                    </option>
                                ))}
                            </Select>
                        </Field>

                        <Field label={t('common.labels.status')} className="w-full md:w-48">
                            <Select
                                value={filters?.status || 'active'}
                                onChange={(event) => handleFilterChange('status', event.target.value)}
                                className="h-11"
                            >
                                <option value="active">{t('members.active')}</option>
                                <option value="inactive">{t('members.inactive')}</option>
                                <option value="all">{t('common.labels.allStatus')}</option>
                            </Select>
                        </Field>
                    </div>
                </Card>

                <div className="mb-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                    {summaryCards.map((card) => (
                        <StatCard
                            key={card.label}
                            title={card.label}
                            value={card.value}
                            subtitle={card.helper}
                            icon={card.icon}
                        />
                    ))}
                </div>

                <Card title={t('members.listTitle')} bodyClassName="p-0">
                    <div className="overflow-x-auto">
                        <Table>
                            <Table.Thead>
                                <Table.Tr>
                                    <Table.Th>{t('common.labels.member')}</Table.Th>
                                    <Table.Th>{t('members.tier')}</Table.Th>
                                    <Table.Th>{t('common.labels.points')}</Table.Th>
                                    <Table.Th>{t('common.labels.totalSpending')}</Table.Th>
                                    <Table.Th>{t('common.labels.transactions')}</Table.Th>
                                    <Table.Th>{t('members.lastPurchase')}</Table.Th>
                                    <Table.Th className="w-28 text-center">{t('common.labels.action')}</Table.Th>
                                </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {members.data.length > 0 ? (
                                    members.data.map((member) => (
                                        <Table.Tr key={member.id}>
                                            <Table.Td>
                                                <Link href={route('members.show', member.id)} className="font-semibold text-[var(--m-text)] transition hover:text-[var(--m-accent)]">
                                                    {member.name}
                                                </Link>
                                                <p className="text-xs text-[var(--m-muted)]">{member.member_code || t('members.noMemberCode')}</p>
                                                <p className="text-xs text-[var(--m-muted)]">{member.no_telp || '-'}</p>
                                            </Table.Td>
                                            <Table.Td>
                                                <Badge tone="accent">{member.loyalty_tier || 'regular'}</Badge>
                                                <p className="mt-2 text-[11px] text-[var(--m-muted)]">
                                                    {member.is_loyalty_member ? t('common.labels.active') : t('common.labels.inactive')}
                                                </p>
                                            </Table.Td>
                                            <Table.Td>{member.loyalty_points || 0}</Table.Td>
                                            <Table.Td>{formatCurrency(member.loyalty_total_spent || 0)}</Table.Td>
                                            <Table.Td>{member.loyalty_transaction_count || 0}</Table.Td>
                                            <Table.Td>{formatDate(member.last_purchase_at, { dateStyle: 'medium' })}</Table.Td>
                                            <Table.Td className="text-center">
                                                <Link
                                                    href={route('members.edit', member.id)}
                                                    aria-label={t('common.a11y.editName', { name: member.name })}
                                                    className={buttonStyles({ variant: 'secondary', size: 'sm', iconOnly: true })}
                                                >
                                                    <IconPencil size={16} aria-hidden="true" />
                                                </Link>
                                            </Table.Td>
                                        </Table.Tr>
                                    ))
                                ) : (
                                    <Table.Tr>
                                        <Table.Td colSpan={7}>
                                            <EmptyState icon={IconUsers} title={t('members.emptyFiltered')} />
                                        </Table.Td>
                                    </Table.Tr>
                                )}
                            </Table.Tbody>
                        </Table>
                    </div>
                </Card>

                {summary?.top_member ? (
                    <div className="mt-4">
                        <Card bodyClassName="flex items-center gap-3 p-4">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--m-accent-soft)] text-[var(--m-accent-text)]">
                                <IconCrown size={20} aria-hidden="true" />
                            </div>
                            <div>
                                <p className="text-sm font-semibold text-[var(--m-text)]">{t('members.topBySpending')}</p>
                                <p className="text-xs text-[var(--m-muted)]">
                                    {summary.top_member.name} • {formatCurrency(summary.top_member.total_spent)}
                                </p>
                            </div>
                        </Card>
                    </div>
                ) : null}

                {members.last_page > 1 && <Pagination links={members.links} perPage={members.per_page} />}

                <div className="mt-6">
                    <Card bodyClassName="flex items-start gap-3 p-4">
                        <div className="rounded-xl bg-[var(--m-surface-muted)] p-2 text-[var(--m-muted)]">
                            <IconFileSearch size={18} aria-hidden="true" />
                        </div>
                        <div>
                            <p className="text-sm font-semibold text-[var(--m-text)]">{t('members.quickHelp')}</p>
                            <p className="mt-1 text-xs leading-6 text-[var(--m-muted)]">{t('members.registrationHelp')}</p>
                        </div>
                    </Card>
                </div>
            </div>
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;