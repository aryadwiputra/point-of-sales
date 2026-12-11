import { Menu, Transition } from '@headlessui/react';
import { Link, router, usePage } from '@inertiajs/react';
import { IconBuildingStore, IconCheck, IconChevronDown, IconLock, IconMenu2 } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';
import MenuData from '@/Utils/Menu';
import { pathOf, resolveMenuContext } from '@/Utils/activeMenu';
import { cn } from '@/Components/UI/cn';
import Button, { IconButton } from '@/Themes/Modern/Components/UI/Button';
import NotificationMenu from './NotificationMenu';
import AccountMenu, { type AuthShape } from './AccountMenu';
import { useTour } from '@/Hooks/useTour';
import { useTheme } from '@/Context/ThemeSwitcherContext';

export type { AuthShape } from './AccountMenu';

type Item = { title: string; href?: string; permissions?: boolean; subdetails?: Item[] };

type Props = { onOpenMenu: () => void; onOpenAppearance: () => void; title: string; menuOpen: boolean };

export default function Topbar({ onOpenMenu, onOpenAppearance, title, menuOpen }: Props) {
    const { t } = useTranslation();
    const { start: startTour, isActive: tourActive } = useTour('dashboard');
    const theme = useTheme();
    const { auth } = usePage().props as unknown as { auth?: AuthShape };
    const { url } = usePage();
    const navigation = MenuData();
    const context = resolveMenuContext(navigation as { title: string; details: Item[] }[], url);
    const currentTitle = title || context?.title || t('appearance.shell.workspace');
    const isChildPage = context?.href && pathOf(context.href) !== pathOf(url);

    return (
        <header className="sticky top-2 z-30 mx-4 mt-2 flex min-h-16 items-center justify-between gap-2 rounded-full border border-[var(--m-border)] bg-[var(--m-surface-solid)] px-3 py-1 shadow-[var(--m-shadow-soft)] sm:px-5 lg:mx-6 lg:px-6">
            <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
                <IconButton label={t('common.openMenu')} aria-expanded={menuOpen} variant="ghost" className="h-11 w-11 shrink-0 lg:hidden" onClick={onOpenMenu}>
                    <IconMenu2 size={21} aria-hidden="true" />
                </IconButton>
                <nav aria-label={t('appearance.shell.breadcrumb')} className="min-w-0">
                    <div className="flex min-h-11 min-w-0 flex-col justify-center">
                        {isChildPage && context && currentTitle !== context.title ? (
                            <Link href={context.href} className="truncate text-xs font-medium text-[var(--m-muted)] hover:text-[var(--m-accent-text)]" title={context.title}>
                                {context.title}
                            </Link>
                        ) : !isChildPage && context?.section && context.section !== currentTitle ? (
                            <span className="hidden truncate text-xs font-medium text-[var(--m-muted)] sm:block">{context.section}</span>
                        ) : null}
                        <p className="truncate text-sm font-semibold text-[var(--m-text)]" title={currentTitle}>{currentTitle}</p>
                    </div>
                </nav>
            </div>
            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
                <OutletMenu auth={auth} />
                <NotificationMenu />
                <span aria-hidden="true" className="mx-1 hidden h-8 w-px bg-[var(--m-border)] sm:block" />
                <AccountMenu
                    auth={auth}
                    onOpenAppearance={onOpenAppearance}
                    onStartTour={startTour}
                    tourActive={tourActive}
                    darkMode={theme?.darkMode}
                    onToggleTheme={theme?.themeSwitcher}
                />
            </div>
        </header>
    );
}

export function OutletMenu({ auth, mobile = false }: { auth?: AuthShape; mobile?: boolean }) {
    const { t } = useTranslation();
    const outlets = auth?.outlets ?? [];
    const current = outlets.find((outlet) => outlet.id === auth?.currentOutlet?.id) ?? auth?.currentOutlet;
    if (!current && outlets.length === 0) return null;
    const container = mobile ? 'relative min-w-0' : 'relative hidden min-w-0 md:block';
    const label = auth?.outletLocked ? t('common.outletLocked') : t('common.selectOutlet');
    const outletName = current?.name || current?.code;
    const accessibleLabel = outletName ? t('appearance.shell.outletControl', { outlet: outletName, action: label }) : label;
    const contents = <><IconBuildingStore size={18} aria-hidden="true" className="shrink-0 text-[var(--m-accent-text)]" /><span className="min-w-0 truncate">{current?.code || current?.name || t('common.selectOutlet')}</span>{auth?.outletLocked ? <IconLock size={15} aria-hidden="true" className="shrink-0 text-[var(--m-muted)]" /> : outlets.length > 1 || !current ? <IconChevronDown size={15} aria-hidden="true" className="shrink-0 text-[var(--m-muted)]" /> : null}</>;
    const buttonClass = 'flex min-h-11 max-w-44 items-center gap-2 rounded-full border border-[var(--m-border)] bg-[var(--m-surface-solid)] px-3 text-sm font-semibold text-[var(--m-text)] transition-colors hover:bg-[var(--m-surface-muted)]';
    if (outlets.length < 2 && current) return <div className={container}><span className={buttonClass} title={auth?.outletLocked ? label : current.name}>{contents}{auth?.outletLocked && <span className="sr-only">{label}</span>}</span></div>;
    return (
        <Menu as="div" className={container}>
            <Menu.Button aria-label={accessibleLabel} title={auth?.outletLocked ? label : outletName || label} className={buttonClass}>{contents}</Menu.Button>
            <Transition enter="transition duration-100 ease-out" enterFrom="opacity-0 translate-y-1" enterTo="opacity-100 translate-y-0" leave="transition duration-75 ease-in" leaveFrom="opacity-100" leaveTo="opacity-0">
                <Menu.Items className="absolute right-0 z-50 mt-2 max-h-80 w-64 max-w-[calc(100vw-2rem)] overflow-auto rounded-2xl border border-[var(--m-border)] bg-[var(--m-surface-solid)] p-1.5 shadow-[var(--m-shadow)] focus:outline-none">
                    {auth?.outletLocked && <p className="px-3 py-2 text-xs text-[var(--m-muted)]">{t('common.outletLocked')}</p>}
                    {outlets.map((outlet) => (
                        <Menu.Item key={outlet.id} disabled={auth?.outletLocked}>
                            <Button variant="ghost" fullWidth disabled={auth?.outletLocked} onClick={() => { if (outlet.id !== current?.id) router.post(route('outlet.switch'), { outlet_id: outlet.id }, { preserveScroll: true }); }} className={cn('!h-auto min-h-11 justify-start gap-2 px-3 py-2 font-normal', outlet.id === current?.id ? 'bg-[var(--m-accent-soft)] font-medium text-[var(--m-accent-text)]' : 'text-[var(--m-text)]')}>
                                <span className="min-w-0 flex-1 truncate">{outlet.code} - {outlet.name}</span>{outlet.id === current?.id && <IconCheck size={15} aria-hidden="true" />}
                            </Button>
                        </Menu.Item>
                    ))}
                </Menu.Items>
            </Transition>
        </Menu>
    );
}
