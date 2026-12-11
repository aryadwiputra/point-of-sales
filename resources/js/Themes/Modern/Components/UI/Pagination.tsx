import { useState } from 'react';
import { Link, router } from '@inertiajs/react';
import { IconChevronLeft, IconChevronRight, IconDots } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/Components/UI/cn';
import { Select } from '@/Themes/Modern/Components/UI/Field';

type LinkItem = {
    url: string | null;
    label: string;
    active?: boolean;
};

const base =
    'inline-flex h-9 min-w-9 items-center justify-center rounded-xl border border-[var(--m-border)] bg-[var(--m-surface-solid)] px-2 text-sm text-[var(--m-muted)] transition-colors hover:bg-[var(--m-surface-muted)] hover:text-[var(--m-text)]';

export default function Pagination({ links = [] }: { links?: LinkItem[] }) {
    const { t } = useTranslation();
    const [perPage, setPerPage] = useState(() =>
        typeof window === 'undefined' ? '10' : new URLSearchParams(window.location.search).get('per_page') || '10',
    );

    if (!links || links.length <= 3) return null;

    const changePerPage = (value: string) => {
        setPerPage(value);
        const url = new URL(window.location.href);
        url.searchParams.set('per_page', value);
        url.searchParams.delete('page');
        router.get(url.pathname + url.search, {}, { preserveState: true, preserveScroll: true });
    };

    const numericLabels = links
        .map((item) => item.label)
        .filter((label) => /^\d+$/.test(label))
        .map(Number);

    const current = links.find((item) => item.active && /^\d+$/.test(item.label))?.label || '?';
    const total = numericLabels.length ? Math.max(...numericLabels) : '?';

    const isPrev = (item: LinkItem, index: number) =>
        index === 0 || item.label.includes('Previous') || item.label.includes('Sebelumnya');
    const isNext = (item: LinkItem, index: number) =>
        index === links.length - 1 || item.label.includes('Next') || item.label.includes('Berikutnya');

    return (
        <nav
            aria-label={t('common.pagination.label')}
            className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center"
        >
            <div className="order-2 flex flex-wrap items-center gap-3 sm:order-1">
                <p className="text-sm text-[var(--m-muted)]">
                    {t('common.pagination.page')}{' '}
                    <span className="font-medium text-[var(--m-text)]">{current}</span>{' '}
                    {t('common.pagination.of')}{' '}
                    <span className="font-medium text-[var(--m-text)]">{total}</span>
                </p>

                <label className="flex items-center gap-1.5 text-sm text-[var(--m-muted)]">
                    <span className="hidden sm:inline">{t('common.pagination.show')}</span>
                    <Select
                        value={perPage}
                        onChange={(event) => changePerPage(event.target.value)}
                        aria-label={t('common.pagination.perPage')}
                        className="!h-9 !w-auto rounded-xl pr-7 text-sm"
                    >
                        <option value="10">10</option>
                        <option value="25">25</option>
                        <option value="50">50</option>
                    </Select>
                    <span className="hidden sm:inline">{t('common.pagination.perPageSuffix')}</span>
                </label>
            </div>

            <ul className="order-1 flex flex-wrap items-center justify-end gap-1.5 sm:order-2">
                {links.map((link, index) => {
                    const prev = isPrev(link, index);
                    const next = isNext(link, index);
                    const ellipsis = !link.url && !/^\d+$/.test(link.label) && !prev && !next;

                    if (ellipsis) {
                        return (
                            <li
                                key={index}
                                aria-hidden="true"
                                className="inline-flex h-9 min-w-9 items-center justify-center text-[var(--m-faint)]"
                            >
                                <IconDots size={16} />
                            </li>
                        );
                    }

                    if (!link.url) {
                        return (
                            <li key={index}>
                                <span
                                    aria-disabled="true"
                                    className={cn(base, 'pointer-events-none opacity-40')}
                                >
                                    {prev ? (
                                        <IconChevronLeft size={16} aria-hidden="true" />
                                    ) : next ? (
                                        <IconChevronRight size={16} aria-hidden="true" />
                                    ) : (
                                        link.label
                                    )}
                                </span>
                            </li>
                        );
                    }

                    return (
                        <li key={index}>
                            <Link
                                href={link.url}
                                preserveScroll
                                aria-current={link.active ? 'page' : undefined}
                                aria-label={
                                    prev
                                        ? t('common.pagination.previousPage')
                                        : next
                                          ? t('common.pagination.nextPage')
                                          : link.label
                                }
                                className={cn(
                                    base,
                                    link.active &&
                                        'border-[var(--m-accent)] bg-[var(--m-accent-soft)] font-semibold text-[var(--m-accent-text)]',
                                )}
                            >
                                {prev ? (
                                    <IconChevronLeft size={16} aria-hidden="true" />
                                ) : next ? (
                                    <IconChevronRight size={16} aria-hidden="true" />
                                ) : (
                                    link.label
                                )}
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}
