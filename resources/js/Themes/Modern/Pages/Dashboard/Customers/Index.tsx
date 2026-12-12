import { useState } from 'react';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import { Head, Link, router } from '@inertiajs/react';
import Button, { IconButton, buttonStyles } from '@/Themes/Modern/Components/UI/Button';
import Card from '@/Themes/Modern/Components/UI/Card';
import ConfirmDialog from '@/Themes/Modern/Components/UI/ConfirmDialog';
import Badge from '@/Themes/Modern/Components/UI/Badge';
import { Input } from '@/Themes/Modern/Components/UI/Field';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Table from '@/Themes/Modern/Components/UI/Table';
import EmptyState from '@/Themes/Modern/Components/UI/EmptyState';
import Pagination from '@/Themes/Modern/Components/UI/Pagination';
import {
    IconCirclePlus,
    IconDatabaseOff,
    IconPencilCog,
    IconTrash,
    IconLayoutGrid,
    IconList,
    IconPhone,
    IconMapPin,
    IconUpload,
    IconDownload,
} from '@tabler/icons-react';
import { useAuthorization } from '@/Utils/authorization';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';

function CustomerCard({ customer, canUpdate, canDelete, onDelete }) {
    const { t } = useTranslation();

    return (
        <Card bodyClassName="!p-5">
            <div className="mb-4 flex items-start justify-between">
                <div className="flex items-center gap-3">
                    {customer.avatar ? (
                        <img
                            src={customer.avatar}
                            alt={customer.name}
                            className="h-12 w-12 flex-shrink-0 rounded-full border border-[var(--m-border)] object-cover"
                        />
                    ) : (
                        <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-[var(--m-accent)] text-lg font-semibold text-[var(--m-accent-contrast)]">
                            {customer.name.charAt(0).toUpperCase()}
                        </div>
                    )}
                    <div>
                        <h3 className="text-base font-semibold text-[var(--m-text)]">
                            <Link href={route('customers.show', customer.id)} className="hover:text-[var(--m-accent-text)]">
                                {customer.name}
                            </Link>
                        </h3>
                        <div className="mt-1 flex flex-wrap gap-1">
                            <Badge tone={customer.is_loyalty_member ? 'accent' : 'neutral'}>
                                {customer.is_loyalty_member ? customer.loyalty_tier : 'non-member'}
                            </Badge>
                            <Badge tone="neutral">{customer.loyalty_points || 0} poin</Badge>
                        </div>
                    </div>
                </div>
            </div>

            <div className="mb-4 space-y-2">
                {customer.no_telp && (
                    <div className="flex items-center gap-2 text-sm text-[var(--m-muted)]">
                        <IconPhone size={16} aria-hidden="true" />
                        <span>{customer.no_telp}</span>
                    </div>
                )}
                {customer.address && (
                    <div className="flex items-start gap-2 text-sm text-[var(--m-muted)]">
                        <IconMapPin size={16} aria-hidden="true" className="mt-0.5 flex-shrink-0" />
                        <span className="line-clamp-2">{customer.address}</span>
                    </div>
                )}
            </div>

            {(canUpdate || canDelete) && (
                <div className="flex gap-2 border-t border-[var(--m-border)] pt-3">
                    {canUpdate && (
                        <Link
                            href={route('customers.edit', customer.id)}
                            className={buttonStyles({ variant: 'secondary', className: 'flex-1 gap-1.5' })}
                        >
                            <IconPencilCog size={16} aria-hidden="true" />
                            <span>{t('common.buttons.edit')}</span>
                        </Link>
                    )}
                    {canDelete && (
                        <Button variant="ghost" onClick={() => onDelete(customer)} className="flex-1 gap-1.5 text-[var(--m-danger)]">
                            <IconTrash size={16} aria-hidden="true" />
                            <span>{t('common.buttons.delete')}</span>
                        </Button>
                    )}
                </div>
            )}
        </Card>
    );
}

export default function Index({ customers }) {
    const { t } = useTranslation();
    const { can } = useAuthorization();
    const [viewMode, setViewMode] = useState('grid');
    const [search, setSearch] = useState('');
    const [confirming, setConfirming] = useState(null);
    const canCreateCustomers = can('customers-create');
    const canEditCustomers = can('customers-edit');
    const canDeleteCustomers = can('customers-delete');

    const submitSearch = (event) => {
        event.preventDefault();
        router.get(route('customers.index'), { search });
    };

    const handleDelete = () => {
        router.delete(route('customers.destroy', confirming.id));
        toast.success(t('common.messages.deletedSuccess'));
        setConfirming(null);
    };

    return (
        <>
            <Head title={t('customers.title')} />

            <div className="mb-6">
                <PageHeader
                    title={t('customers.title')}
                    description={t('customers.registeredCount', { count: customers.total || customers.data?.length || 0 })}
                    actions={
                        canCreateCustomers && (
                            <div className="flex items-center gap-2">
                                <Link href={route('export.customers')} className={buttonStyles({ variant: 'secondary' })}>
                                    <IconDownload size={18} aria-hidden="true" />
                                    {t('common.buttons.export')}
                                </Link>
                                <Button variant="secondary" onClick={() => document.getElementById('import-customers-input')?.click()}>
                                    <IconUpload size={18} aria-hidden="true" />
                                    {t('common.buttons.import')}
                                </Button>
                                <Input
                                    id="import-customers-input"
                                    type="file"
                                    accept=".xlsx,.xls,.csv"
                                    className="hidden"
                                    aria-label={t('customers.importTitle')}
                                    onChange={(event) => {
                                        const file = event.target.files && event.target.files[0];
                                        if (file) router.post(route('import.customers'), { file });
                                    }}
                                />
                                <Link href={route('customers.create')} className={buttonStyles({ className: 'shadow-[var(--m-shadow-soft)]' })}>
                                    <IconCirclePlus size={18} aria-hidden="true" />
                                    {t('customers.addCustomer')}
                                </Link>
                            </div>
                        )
                    }
                />
            </div>

            <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <form onSubmit={submitSearch} className="flex w-full gap-2 sm:max-w-sm">
                    <Input
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder={t('customers.searchPlaceholder')}
                        aria-label={t('customers.searchLabel')}
                    />
                    <Button type="submit" variant="secondary">
                        {t('common.buttons.search')}
                    </Button>
                </form>
                <div className="flex items-center gap-2">
                    <IconButton
                        label={t('common.view.grid')}
                        variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
                        onClick={() => setViewMode('grid')}
                    >
                        <IconLayoutGrid size={20} aria-hidden="true" />
                    </IconButton>
                    <IconButton
                        label={t('common.view.list')}
                        variant={viewMode === 'list' ? 'secondary' : 'ghost'}
                        onClick={() => setViewMode('list')}
                    >
                        <IconList size={20} aria-hidden="true" />
                    </IconButton>
                </div>
            </div>

            {customers.data.length > 0 ? (
                viewMode === 'grid' ? (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {customers.data.map((customer) => (
                            <CustomerCard
                                key={customer.id}
                                customer={customer}
                                canUpdate={canEditCustomers}
                                canDelete={canDeleteCustomers}
                                onDelete={setConfirming}
                            />
                        ))}
                    </div>
                ) : (
                    <Card title={t('customers.dataTitle')} bodyClassName="!p-0">
                        <Table>
                            <Table.Thead>
                                <Table.Tr>
                                    <Table.Th className="w-10">{t('common.labels.no')}</Table.Th>
                                    <Table.Th>{t('customers.title')}</Table.Th>
                                    <Table.Th>{t('customers.loyalty')}</Table.Th>
                                    <Table.Th>{t('customers.phoneTable')}</Table.Th>
                                    <Table.Th>{t('customers.address')}</Table.Th>
                                    <Table.Th></Table.Th>
                                </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {customers.data.map((customer, index) => (
                                    <Table.Tr key={customer.id}>
                                        <Table.Td className="text-center">
                                            {index + 1 + (customers.current_page - 1) * customers.per_page}
                                        </Table.Td>
                                        <Table.Td>
                                            <div className="flex items-center gap-3">
                                                {customer.avatar ? (
                                                    <img
                                                        src={customer.avatar}
                                                        alt={customer.name}
                                                        className="h-10 w-10 flex-shrink-0 rounded-full border border-[var(--m-border)] object-cover"
                                                    />
                                                ) : (
                                                    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-[var(--m-accent)] text-sm font-semibold text-[var(--m-accent-contrast)]">
                                                        {customer.name.charAt(0).toUpperCase()}
                                                    </div>
                                                )}
                                                <p className="text-sm font-medium text-[var(--m-text)]">
                                                    <Link href={route('customers.show', customer.id)} className="hover:text-[var(--m-accent-text)]">
                                                        {customer.name}
                                                    </Link>
                                                </p>
                                            </div>
                                        </Table.Td>
                                        <Table.Td>
                                            <div className="flex flex-col">
                                                <span className="text-xs font-semibold text-[var(--m-accent-text)]">
                                                    {customer.is_loyalty_member ? customer.loyalty_tier : 'non-member'}
                                                </span>
                                                <span className="text-xs text-[var(--m-muted)]">
                                                    {customer.loyalty_points || 0} poin
                                                </span>
                                            </div>
                                        </Table.Td>
                                        <Table.Td>
                                            <span className="text-sm text-[var(--m-muted)]">{customer.no_telp || '-'}</span>
                                        </Table.Td>
                                        <Table.Td>
                                            <p className="line-clamp-1 text-sm text-[var(--m-muted)]">{customer.address || '-'}</p>
                                        </Table.Td>
                                        <Table.Td>
                                            <div className="flex gap-2">
                                                {canEditCustomers && (
                                                    <Link
                                                        href={route('customers.edit', customer.id)}
                                                        aria-label={t('common.a11y.editName', { name: customer.name })}
                                                        className={buttonStyles({ size: 'sm', iconOnly: true, variant: 'secondary' })}
                                                    >
                                                        <IconPencilCog size={16} aria-hidden="true" />
                                                    </Link>
                                                )}
                                                {canDeleteCustomers && (
                                                    <IconButton
                                                        label={t('common.a11y.deleteName', { name: customer.name })}
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => setConfirming(customer)}
                                                    >
                                                        <IconTrash size={16} aria-hidden="true" />
                                                    </IconButton>
                                                )}
                                            </div>
                                        </Table.Td>
                                    </Table.Tr>
                                ))}
                            </Table.Tbody>
                        </Table>
                    </Card>
                )
            ) : (
                <Card bodyClassName="!p-0">
                    <EmptyState
                        icon={IconDatabaseOff}
                        title={t('customers.emptyTitle')}
                        description={t('customers.emptyDescription')}
                        action={
                            canCreateCustomers && (
                                <Link href={route('customers.create')} className={buttonStyles()}>
                                    <IconCirclePlus size={18} aria-hidden="true" />
                                    {t('customers.addCustomer')}
                                </Link>
                            )
                        }
                    />
                </Card>
            )}

            {customers.last_page !== 1 && (
                <div className="mt-4">
                    <Pagination links={customers.links} perPage={customers.per_page} />
                </div>
            )}

            <ConfirmDialog
                open={Boolean(confirming)}
                onClose={() => setConfirming(null)}
                onConfirm={handleDelete}
                title={t('customers.deleteTitle')}
                description={t('customers.deleteDescription', { name: confirming?.name })}
            />
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;