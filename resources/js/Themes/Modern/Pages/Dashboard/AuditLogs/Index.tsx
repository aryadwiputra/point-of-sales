import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import { Head, Link, router } from '@inertiajs/react';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Card from '@/Themes/Modern/Components/UI/Card';
import Table from '@/Themes/Modern/Components/UI/Table';
import Badge from '@/Themes/Modern/Components/UI/Badge';
import EmptyState from '@/Themes/Modern/Components/UI/EmptyState';
import Pagination from '@/Themes/Modern/Components/UI/Pagination';
import SearchInput from '@/Themes/Modern/Components/UI/SearchInput';
import DateInput from '@/Themes/Modern/Components/UI/DateInput';
import { Field } from '@/Themes/Modern/Components/UI/Field';
import Select from '@/Themes/Modern/Components/UI/Select';
import { IconEye, IconFileSearch } from '@tabler/icons-react';
import { formatDateTime } from '@/Utils/format';
import { useTranslation } from 'react-i18next';

export default function Index({ auditLogs, filters, users = [], modules = [], events = [] }) {
    const { t } = useTranslation();

    const updateFilters = (nextFilters) => {
        router.get(route('audit-logs.index'), nextFilters, { preserveState: true, replace: true });
    };

    return (
        <>
            <Head title={t('auditLogs.pageTitle')} />

            <div className="w-full">
                <PageHeader
                    className="mb-6"
                    title={t('auditLogs.pageTitle')}
                    description={t('auditLogs.subtitle')}
                />

                <Card bodyClassName="p-4" className="mb-4">
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                        <Field label={t('auditLogs.actor')}>
                            <Select
                                value={filters?.user_id || ''}
                                onChange={(event) => updateFilters({ ...filters, user_id: event.target.value })}
                                className="h-11"
                            >
                                <option value="">{t('auditLogs.allActors')}</option>
                                {users.map((user) => (
                                    <option key={user.id} value={user.id}>
                                        {user.name}
                                    </option>
                                ))}
                            </Select>
                        </Field>

                        <Field label={t('auditLogs.module')}>
                            <Select
                                value={filters?.module || ''}
                                onChange={(event) => updateFilters({ ...filters, module: event.target.value })}
                                className="h-11"
                            >
                                <option value="">{t('auditLogs.allModules')}</option>
                                {modules.map((module) => (
                                    <option key={module} value={module}>
                                        {module}
                                    </option>
                                ))}
                            </Select>
                        </Field>

                        <Field label={t('auditLogs.event')}>
                            <Select
                                value={filters?.event || ''}
                                onChange={(event) => updateFilters({ ...filters, event: event.target.value })}
                                className="h-11"
                            >
                                <option value="">{t('auditLogs.allEvents')}</option>
                                {events.map((event) => (
                                    <option key={event} value={event}>
                                        {event}
                                    </option>
                                ))}
                            </Select>
                        </Field>

                        <Field label={t('auditLogs.fromDate')}>
                            <DateInput
                                value={filters?.date_from || ''}
                                onChange={(event) => updateFilters({ ...filters, date_from: event.target.value })}
                            />
                        </Field>

                        <Field label={t('auditLogs.toDate')}>
                            <DateInput
                                value={filters?.date_to || ''}
                                onChange={(event) => updateFilters({ ...filters, date_to: event.target.value })}
                            />
                        </Field>

                        <SearchInput
                            label={t('auditLogs.search')}
                            value={filters?.search || ''}
                            onChange={(event) => updateFilters({ ...filters, search: event.target.value })}
                            placeholder={t('auditLogs.searchPlaceholder')}
                        />
                    </div>
                </Card>

                <Card title={t('auditLogs.historyTitle')} bodyClassName="p-0">
                    <div className="overflow-x-auto">
                        <Table>
                            <Table.Thead>
                                <Table.Tr>
                                    <Table.Th>{t('auditLogs.time')}</Table.Th>
                                    <Table.Th>{t('auditLogs.actor')}</Table.Th>
                                    <Table.Th>{t('auditLogs.module')}</Table.Th>
                                    <Table.Th>{t('auditLogs.event')}</Table.Th>
                                    <Table.Th>{t('auditLogs.target')}</Table.Th>
                                    <Table.Th>{t('auditLogs.description')}</Table.Th>
                                    <Table.Th className="w-24 text-center">{t('common.labels.action')}</Table.Th>
                                </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {auditLogs.data.length > 0 ? (
                                    auditLogs.data.map((log) => (
                                        <Table.Tr key={log.id}>
                                            <Table.Td className="whitespace-nowrap text-[var(--m-muted)]">
                                                {formatDateTime(log.created_at, { dateStyle: 'medium', timeStyle: 'short' })}
                                            </Table.Td>
                                            <Table.Td>
                                                <p className="font-semibold text-[var(--m-text)]">{log.user?.name || t('auditLogs.system')}</p>
                                                <p className="text-xs text-[var(--m-muted)]">{log.user?.email || '-'}</p>
                                            </Table.Td>
                                            <Table.Td>
                                                <Badge tone="neutral">{log.module}</Badge>
                                            </Table.Td>
                                            <Table.Td>
                                                <Badge tone="accent">{log.event}</Badge>
                                            </Table.Td>
                                            <Table.Td>{log.target_label || '-'}</Table.Td>
                                            <Table.Td className="max-w-md truncate">{log.description}</Table.Td>
                                            <Table.Td className="text-center">
                                                <Link
                                                    href={route('audit-logs.show', log.id)}
                                                    aria-label={t('auditLogs.detail')}
                                                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--m-border-strong)] px-3 py-1.5 text-xs font-medium text-[var(--m-text)] transition hover:bg-[var(--m-surface-muted)]"
                                                >
                                                    <IconEye size={14} aria-hidden="true" />
                                                    {t('auditLogs.detail')}
                                                </Link>
                                            </Table.Td>
                                        </Table.Tr>
                                    ))
                                ) : (
                                    <Table.Tr>
                                        <Table.Td colSpan={7}>
                                            <EmptyState icon={IconFileSearch} title={t('auditLogs.empty')} />
                                        </Table.Td>
                                    </Table.Tr>
                                )}
                            </Table.Tbody>
                        </Table>
                    </div>
                </Card>

                {auditLogs.last_page > 1 && <Pagination links={auditLogs.links} perPage={auditLogs.per_page} />}
            </div>
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;