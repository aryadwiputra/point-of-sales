import { useState } from 'react';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import { Head, Link, router } from '@inertiajs/react';
import Button, { IconButton, buttonStyles } from '@/Themes/Modern/Components/UI/Button';
import Card from '@/Themes/Modern/Components/UI/Card';
import ConfirmDialog from '@/Themes/Modern/Components/UI/ConfirmDialog';
import { Input } from '@/Themes/Modern/Components/UI/Field';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Table from '@/Themes/Modern/Components/UI/Table';
import EmptyState from '@/Themes/Modern/Components/UI/EmptyState';
import Pagination from '@/Themes/Modern/Components/UI/Pagination';
import { useAuthorization } from '@/Utils/authorization';
import toast from 'react-hot-toast';
import {
    IconCirclePlus,
    IconDatabaseOff,
    IconPencilCog,
    IconTrash,
    IconLayoutGrid,
    IconList,
    IconCategory,
} from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';

function CategoryCard({ category, canUpdate, canDelete, onDelete }) {
    const { t } = useTranslation();

    return (
        <Card
            className="group overflow-hidden hover:shadow-[var(--m-shadow)]"
            bodyClassName="!p-0"
        >
            <div className="relative aspect-[3/2] overflow-hidden bg-[var(--m-surface-muted)]">
                {category.image ? (
                    <img
                        src={category.image}
                        alt={category.name}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        loading="lazy"
                    />
                ) : (
                    <div className="flex h-full w-full items-center justify-center">
                        <IconCategory size={48} className="text-[var(--m-faint)]" strokeWidth={1} />
                    </div>
                )}

                {(canUpdate || canDelete) && (
                    <div className="absolute inset-0 flex items-center justify-center gap-2 bg-[var(--m-overlay)] opacity-0 transition-all group-hover:opacity-100">
                        {canUpdate && (
                            <Link
                                href={route('categories.edit', category.id)}
                                aria-label={t('common.a11y.editName', { name: category.name })}
                                className={buttonStyles({ size: 'sm', iconOnly: true, variant: 'secondary' })}
                            >
                                <IconPencilCog size={18} aria-hidden="true" />
                            </Link>
                        )}
                        {canDelete && (
                            <IconButton
                                label={t('common.a11y.deleteName', { name: category.name })}
                                variant="secondary"
                                size="sm"
                                onClick={() => onDelete(category)}
                            >
                                <IconTrash size={18} aria-hidden="true" />
                            </IconButton>
                        )}
                    </div>
                )}
            </div>

            <div className="p-4">
                <h3 className="mb-1 text-base font-semibold text-[var(--m-text)]">{category.name}</h3>
                {category.description && (
                    <p className="line-clamp-2 text-sm text-[var(--m-muted)]">{category.description}</p>
                )}
            </div>
        </Card>
    );
}

export default function Index({ categories }) {
    const { t } = useTranslation();
    const { can } = useAuthorization();
    const [viewMode, setViewMode] = useState('grid');
    const [search, setSearch] = useState('');
    const [confirming, setConfirming] = useState(null);
    const canCreateCategories = can('categories-create');
    const canEditCategories = can('categories-edit');
    const canDeleteCategories = can('categories-delete');

    const submitSearch = (event) => {
        event.preventDefault();
        router.get(route('categories.index'), { search });
    };

    const handleDelete = () => {
        router.delete(route('categories.destroy', confirming.id));
        toast.success(t('common.messages.deletedSuccess'));
        setConfirming(null);
    };

    return (
        <>
            <Head title={t('categories.title')} />

            <div className="mb-6">
                <PageHeader
                    title={t('categories.title')}
                    description={t('categories.registeredCount', { count: categories.total || categories.data?.length || 0 })}
                    actions={
                        canCreateCategories && (
                            <Link
                                href={route('categories.create')}
                                className={buttonStyles({ className: 'shadow-[var(--m-shadow-soft)]' })}
                            >
                                <IconCirclePlus size={18} aria-hidden="true" />
                                {t('categories.addCategory')}
                            </Link>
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
                        placeholder={t('categories.searchPlaceholder')}
                        aria-label={t('categories.searchLabel')}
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

            {categories.data.length > 0 ? (
                viewMode === 'grid' ? (
                    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                        {categories.data.map((category) => (
                            <CategoryCard
                                key={category.id}
                                category={category}
                                canUpdate={canEditCategories}
                                canDelete={canDeleteCategories}
                                onDelete={setConfirming}
                            />
                        ))}
                    </div>
                ) : (
                    <Card title={t('categories.dataTitle')} bodyClassName="!p-0">
                        <Table>
                            <Table.Thead>
                                <Table.Tr>
                                    <Table.Th className="w-10">{t('common.labels.no')}</Table.Th>
                                    <Table.Th>{t('products.category')}</Table.Th>
                                    <Table.Th>{t('common.labels.description')}</Table.Th>
                                    <Table.Th></Table.Th>
                                </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {categories.data.map((category, index) => (
                                    <Table.Tr key={category.id}>
                                        <Table.Td className="text-center">
                                            {index + 1 + (categories.current_page - 1) * categories.per_page}
                                        </Table.Td>
                                        <Table.Td>
                                            <div className="flex items-center gap-3">
                                                <div className="h-12 w-12 flex-shrink-0 overflow-hidden rounded-xl bg-[var(--m-surface-muted)]">
                                                    {category.image ? (
                                                        <img
                                                            src={category.image}
                                                            alt={category.name}
                                                            className="h-full w-full object-cover"
                                                        />
                                                    ) : (
                                                        <div className="flex h-full w-full items-center justify-center">
                                                            <IconCategory size={20} className="text-[var(--m-faint)]" />
                                                        </div>
                                                    )}
                                                </div>
                                                <p className="text-sm font-medium text-[var(--m-text)]">{category.name}</p>
                                            </div>
                                        </Table.Td>
                                        <Table.Td>
                                            <p className="line-clamp-2 text-sm text-[var(--m-muted)]">
                                                {category.description || '-'}
                                            </p>
                                        </Table.Td>
                                        <Table.Td>
                                            <div className="flex gap-2">
                                                {canEditCategories && (
                                                    <Link
                                                        href={route('categories.edit', category.id)}
                                                        aria-label={t('common.a11y.editName', { name: category.name })}
                                                        className={buttonStyles({ size: 'sm', iconOnly: true, variant: 'secondary' })}
                                                    >
                                                        <IconPencilCog size={16} aria-hidden="true" />
                                                    </Link>
                                                )}
                                                {canDeleteCategories && (
                                                    <IconButton
                                                        label={t('common.a11y.deleteName', { name: category.name })}
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => setConfirming(category)}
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
                        title={t('categories.emptyTitle')}
                        description={t('categories.emptyDescription')}
                        action={
                            canCreateCategories && (
                                <Link href={route('categories.create')} className={buttonStyles()}>
                                    <IconCirclePlus size={18} aria-hidden="true" />
                                    {t('categories.addCategory')}
                                </Link>
                            )
                        }
                    />
                </Card>
            )}

            {categories.last_page !== 1 && (
                <div className="mt-4">
                    <Pagination links={categories.links} perPage={categories.per_page} />
                </div>
            )}

            <ConfirmDialog
                open={Boolean(confirming)}
                onClose={() => setConfirming(null)}
                onConfirm={handleDelete}
                title={t('categories.deleteTitle')}
                description={t('categories.deleteDescription', { name: confirming?.name })}
            />
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;