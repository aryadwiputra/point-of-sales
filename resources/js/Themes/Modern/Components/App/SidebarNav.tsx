import { Link, usePage } from '@inertiajs/react';
import { useLayoutEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { IconHeartFilled } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';
import Menu from '@/Utils/Menu';
import { resolveActiveHref } from '@/Utils/activeMenu';
import { BrandLogo, BrandMark } from '@/Components/Brand/Logo';
import { cn } from '@/Components/UI/cn';

type Item = { title: string; href?: string; icon?: ReactNode; permissions?: boolean; subdetails?: Item[] };

function hrefsOf(items: Item[]): { href?: string }[] {
    return items.flatMap((item) => (item.subdetails ? hrefsOf(item.subdetails) : [{ href: item.href }]));
}

export default function SidebarNav({ onNavigate, collapsible = false }: { onNavigate?: () => void; collapsible?: boolean }) {
    const { t } = useTranslation();
    const { appVersion, auth } = usePage().props as { appVersion?: string; auth?: { user?: { id?: number | string } } };
    const { url } = usePage();
    const navRef = useRef<HTMLElement>(null);
    const scrollPosition = useRef(0);
    const compactScroll = useRef(false);
    const storageKey = `sidebar-scroll:${auth?.user?.id ?? 'guest'}:${collapsible ? 'desktop' : 'mobile'}`;

    useLayoutEffect(() => {
        try {
            const saved = Number(sessionStorage.getItem(storageKey));
            scrollPosition.current = Number.isFinite(saved) && saved >= 0 ? saved : 0;
        } catch {
            scrollPosition.current = 0;
        }
        const timer = window.setTimeout(() => {
            const nav = navRef.current;
            const sidebar = nav?.closest('.modern-sidebar');
            if (nav && (!collapsible || sidebar?.matches(':hover, :has(:focus-visible)'))) {
                nav.scrollTop = scrollPosition.current;
            }
        }, 100);
        return () => window.clearTimeout(timer);
    }, [storageKey, collapsible]);

    const restoreScroll = () => {
        if (!collapsible) return;
        requestAnimationFrame(() => {
            if (navRef.current) navRef.current.scrollTop = scrollPosition.current;
        });
    };

    const saveScroll = () => {
        const nav = navRef.current;
        if (!nav) return;
        const sidebar = nav.closest('.modern-sidebar');
        // Collapsing the rail can clamp scrollTop without the user scrolling.
        if (collapsible && !sidebar?.matches(':hover, :has(:focus-visible)') && !compactScroll.current) return;
        compactScroll.current = false;
        scrollPosition.current = nav.scrollTop;
        try {
            sessionStorage.setItem(storageKey, String(nav.scrollTop));
        } catch {
            // Keep navigation usable when storage is unavailable.
        }
    };
    const navigation = Menu();
    const activeHref = resolveActiveHref(hrefsOf(navigation.flatMap((section) => section.details as Item[])), url);

    return (
        <div className="flex h-full min-h-0 flex-col" onMouseEnter={restoreScroll} onFocusCapture={restoreScroll}>
            <div className="flex h-16 shrink-0 items-center gap-3 px-5">
                {collapsible && <BrandMark size={30} tone="mono" className="modern-sidebar-mark text-[var(--m-text)] group-hover/sidebar:hidden" />}
                <BrandLogo height={34} tone="mono" className={cn('text-[var(--m-text)]', collapsible && 'modern-sidebar-logo hidden group-hover/sidebar:block')} />
            </div>

            <nav ref={navRef} onScroll={saveScroll} onWheel={(event) => {
                if (collapsible && !event.currentTarget.closest('.modern-sidebar')?.matches(':hover, :has(:focus-visible)')) {
                    compactScroll.current = true;
                    window.setTimeout(() => { compactScroll.current = false; }, 200);
                }
            }} aria-label={t('appearance.shell.navigation')} className={cn('m-scroll min-h-0 flex-1 overflow-y-auto pb-4', collapsible ? 'px-2' : 'px-3')}>
                {navigation.map((section, sectionIndex) => {
                    const details = (section.details as Item[]).filter((detail) => detail.permissions);
                    if (!details.length) return null;

                    return (
                        <div key={sectionIndex} className="mb-4">
                            <p className={cn('whitespace-nowrap px-3 pb-2 pt-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--m-faint)]', collapsible && 'modern-sidebar-heading')}>
                                {section.title}
                            </p>
                            <div className="space-y-1">
                                {details.flatMap((detail, detailIndex) => {
                                    if (detail.subdetails) {
                                        const children = detail.subdetails.filter((child) => child.permissions);

                                        if (!children.length) return [];

                                        return (
                                            <div key={`${sectionIndex}-${detailIndex}`} className="pt-2">
                                                <p className={cn('whitespace-nowrap px-3 pb-1 text-xs font-medium text-[var(--m-muted)]', collapsible && 'modern-sidebar-heading')}>
                                                    {detail.title}
                                                </p>
                                                {children.map((child, childIndex) => (
                                                    <NavItem
                                                        key={`${sectionIndex}-${detailIndex}-${childIndex}`}
                                                        item={child}
                                                        active={child.href === activeHref}
                                                        onNavigate={onNavigate}
                                                        collapsible={collapsible}
                                                    />
                                                ))}
                                            </div>
                                        );
                                    }

                                    return (
                                        <NavItem
                                            key={`${sectionIndex}-${detailIndex}`}
                                            item={detail}
                                            active={detail.href === activeHref}
                                            onNavigate={onNavigate}
                                            collapsible={collapsible}
                                        />
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </nav>

            <div className={cn('shrink-0 overflow-hidden border-t border-[var(--m-border)] px-5 py-4', collapsible && 'modern-sidebar-footer hidden group-hover/sidebar:block')}>
                <p className="text-[11px] text-[var(--m-faint)]">Dikasir {appVersion}</p>
                <p className="mt-1 flex items-center gap-1 text-[11px] text-[var(--m-faint)]">
                    <span>{t('common.builtWithLove')}</span>
                    <IconHeartFilled size={10} aria-hidden="true" className="text-[var(--m-danger)]" />
                    <a
                        href="https://aryadwip.com"
                        target="_blank"
                        rel="author noopener noreferrer"
                        className="transition-colors hover:text-[var(--m-text)]"
                    >
                        Arya Dwi Putra
                    </a>
                </p>
            </div>
        </div>
    );
}

function NavItem({
    item,
    active,
    onNavigate,
    collapsible,
}: {
    item: Item;
    active: boolean;
    onNavigate?: () => void;
    collapsible?: boolean;
}) {
    if (!item.href) return null;

    return (
        <Link
            href={item.href}
            onClick={onNavigate}
            aria-label={item.title}
            title={collapsible ? item.title : undefined}
            aria-current={active ? 'page' : undefined}
            className={cn(
                'flex min-h-10 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
                active
                    ? 'bg-[var(--m-accent-soft)] text-[var(--m-accent-text)]'
                    : 'text-[var(--m-muted)] hover:bg-[var(--m-surface-muted)] hover:text-[var(--m-text)]',
            )}
        >
            <span
                className={cn(
                    'flex h-5 w-5 shrink-0 items-center justify-center',
                    active ? 'text-[var(--m-accent-text)]' : 'text-[var(--m-faint)]',
                )}
            >
                {item.icon}
            </span>
            <span className={cn('truncate', collapsible && 'modern-sidebar-heading')}>{item.title}</span>
        </Link>
    );
}
