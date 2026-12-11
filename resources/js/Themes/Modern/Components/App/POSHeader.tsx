import { useState } from 'react';
import { Menu, Transition } from '@headlessui/react';
import { Link } from '@inertiajs/react';
import { IconArrowsMaximize, IconArrowsMinimize, IconHistory, IconHome, IconMenu2, IconWallet } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';
import { BrandMark } from '@/Components/Brand/Logo';
import { formatNumber, formatTime } from '@/Utils/format';
import { IconButton } from '@/Themes/Modern/Components/UI/Button';
import AccountMenu, { type AuthShape } from './AccountMenu';
import AppearanceDialog from './AppearanceDialog';
import NotificationMenu from './NotificationMenu';

type Shift = { id: number | string; expected_cash?: number | string | null } | null;

type Props = {
    auth?: AuthShape;
    shift?: Shift;
    currentTime: Date;
    isFullscreen: boolean;
    onToggleFullscreen: () => void;
    darkMode: boolean;
    onToggleTheme: () => void;
    onStartTour: () => void;
    tourActive: boolean;
};

export default function POSHeader({ auth, shift, currentTime, isFullscreen, onToggleFullscreen, darkMode, onToggleTheme, onStartTour, tourActive }: Props) {
    const { t } = useTranslation();
    const [appearanceOpen, setAppearanceOpen] = useState(false);
    const fullscreenLabel = isFullscreen ? t('common.exitFullscreen') : t('common.fullscreen');

    return (
        <>
            <header className="sticky top-2 z-30 mx-4 mt-2 flex h-14 items-center justify-between gap-2 rounded-full border border-[var(--m-border)] bg-[var(--m-surface-solid)] px-3 py-1 shadow-[var(--m-shadow-soft)] sm:px-5">
                <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
                    <Menu as="div" className="relative shrink-0 lg:hidden">
                        <Menu.Button aria-label={t('common.openMenu')} className="flex h-11 w-11 items-center justify-center rounded-xl text-[var(--m-muted)] hover:bg-[var(--m-surface-muted)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--m-accent)]"><IconMenu2 size={21} aria-hidden="true" /></Menu.Button>
                        <Transition enter="transition duration-100 ease-out" enterFrom="opacity-0 translate-y-1" enterTo="opacity-100 translate-y-0" leave="transition duration-75 ease-in" leaveFrom="opacity-100" leaveTo="opacity-0">
                            <Menu.Items className="absolute left-0 z-50 mt-2 w-56 max-w-[calc(100vw-2rem)] rounded-2xl border border-[var(--m-border)] bg-[var(--m-surface-solid)] p-1.5 shadow-[var(--m-shadow)] focus:outline-none">
                                <Menu.Item><Link href={route('dashboard')} className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm text-[var(--m-text)] hover:bg-[var(--m-surface-muted)]"><IconHome size={18} aria-hidden="true" />{t('common.dashboard')}</Link></Menu.Item>
                                <Menu.Item><Link href={route('transactions.history')} className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm text-[var(--m-text)] hover:bg-[var(--m-surface-muted)]"><IconHistory size={18} aria-hidden="true" />{t('transactions.historyTitle')}</Link></Menu.Item>
                            </Menu.Items>
                        </Transition>
                    </Menu>
                    <Link href={route('dashboard')} aria-label={t('common.dashboard')} className="hidden min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl hover:bg-[var(--m-surface-muted)] sm:flex"><BrandMark size={30} /></Link>
                    {shift ? (
                        <Link href={route('cashier-shifts.show', shift.id)} title={auth?.currentOutlet?.name ?? undefined} className="flex min-h-11 min-w-0 flex-col justify-center rounded-lg hover:underline">
                            <span className="truncate text-sm font-semibold text-[var(--m-text)]">{auth?.currentOutlet?.code || 'Dikasir'}</span>
                            <span className="flex min-w-0 items-center gap-1 text-xs font-medium text-[var(--m-success)]"><IconWallet size={14} aria-hidden="true" /><span className="truncate">{t('cashierShifts.activeShiftLower')}<span className="hidden xl:inline"> · {formatNumber(shift.expected_cash || 0)}</span></span></span>
                        </Link>
                    ) : (
                        <div className="flex min-h-11 min-w-0 flex-col justify-center">
                            <p className="truncate text-sm font-semibold text-[var(--m-text)]" title={auth?.currentOutlet?.name ?? undefined}>{auth?.currentOutlet?.code || 'Dikasir'}</p>
                            <p className="truncate text-xs text-[var(--m-muted)]" title={t('transactions.shiftNotOpen')}>{t('transactions.shiftNotOpen')}</p>
                        </div>
                    )}
                    <time className="ml-3 hidden border-l border-[var(--m-border)] pl-4 text-sm font-semibold tabular-nums text-[var(--m-text)] sm:block">{formatTime(currentTime)}</time>
                </div>
                <div className="flex shrink-0 items-center gap-1 sm:gap-2">
                    <Link href={route('transactions.history')} className="hidden min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-medium text-[var(--m-muted)] hover:bg-[var(--m-surface-muted)] hover:text-[var(--m-text)] lg:flex"><IconHistory size={18} aria-hidden="true" />{t('common.history')}</Link>
                    <NotificationMenu />
                    <IconButton label={fullscreenLabel} variant="ghost" className="h-11 w-11" onClick={onToggleFullscreen}>{isFullscreen ? <IconArrowsMinimize size={19} aria-hidden="true" /> : <IconArrowsMaximize size={19} aria-hidden="true" />}</IconButton>
                    <span aria-hidden="true" className="mx-1 hidden h-8 w-px bg-[var(--m-border)] sm:block" />
                    <AccountMenu auth={auth} onOpenAppearance={() => setAppearanceOpen(true)} onStartTour={onStartTour} tourActive={tourActive} darkMode={darkMode} onToggleTheme={onToggleTheme} />
                </div>
            </header>
            <AppearanceDialog open={appearanceOpen} onClose={() => setAppearanceOpen(false)} />
        </>
    );
}
