import { useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import { IconDatabaseOff, IconShield } from '@tabler/icons-react';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import SearchInput from '@/Themes/Modern/Components/UI/SearchInput';
import Pagination from '@/Themes/Modern/Components/UI/Pagination';
import type { NamedEntity, Paginated } from '@/Types';
import { useTranslation } from 'react-i18next';

export default function Index() {
    const { t } = useTranslation();
    const { permissions } = usePage<{ permissions: Paginated<NamedEntity> }>().props;
    const [search, setSearch] = useState('');

    const submitSearch = (event) => {
        event.preventDefault();
        router.get(route('permissions.index'), { search });
    };

    return (
        <>
            <Head title={t('permissions.title')} />

            <PageHeader
                title={t('permissions.title')}
                description={`${permissions.total || permissions.data?.length || 0} hak akses terdaftar`}
            />

            <form onSubmit={submitSearch} className="mb-4 w-full sm:w-80">
                <SearchInput
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    label={t('permissions.search')}
                    placeholder={t('permissions.searchPlaceholder')}
                />
            </form>

            {permissions.data.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
                    {permissions.data.map((permission, i) => (
                        <div
                            key={permission.id || i}
                            className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface-solid)] p-4 transition-all hover:border-[var(--m-accent)] hover:shadow-md"
                        >
                            <div className="flex items-center gap-2">
                                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--m-accent)]/10">
                                    <IconShield size={16} className="text-[var(--m-accent-text)]" />
                                </div>
                                <span className="truncate text-sm font-medium text-[var(--m-text)]">
                                    {permission.name}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center rounded-xl border border-[var(--m-border)] bg-[var(--m-surface-solid)] py-16">
                    <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--m-surface-tint)]">
                        <IconDatabaseOff size={32} className="text-[var(--m-muted)]" strokeWidth={1.5} />
                    </div>
                    <h3 className="mb-1 text-lg font-medium text-[var(--m-text)]">{t('permissions.emptyTitle')}</h3>
                    <p className="text-sm text-[var(--m-muted)]">{t('permissions.notFound')}</p>
                </div>
            )}

            {permissions.last_page !== 1 && <Pagination links={permissions.links} />}
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;
