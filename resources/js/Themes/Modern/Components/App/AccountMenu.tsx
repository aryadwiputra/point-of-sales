import { Menu, Transition } from '@headlessui/react';
import { Link, router, usePage } from '@inertiajs/react';
import { IconLanguage, IconLogout, IconMoon, IconPalette, IconQuestionMark, IconSun, IconUser } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';
import Button from '@/Themes/Modern/Components/UI/Button';

export type AuthShape = {
    user?: { name?: string; email?: string; avatar?: string | null };
    outlets?: { id: number | string; code: string; name: string }[];
    currentOutlet?: { id: number | string; code?: string; name?: string } | null;
    outletLocked?: boolean;
    super?: boolean;
};

type Props = {
    auth?: AuthShape;
    onOpenAppearance: () => void;
    onStartTour: () => void;
    tourActive: boolean;
    darkMode?: boolean;
    onToggleTheme?: () => void;
};

export default function AccountMenu({ auth, onOpenAppearance, onStartTour, tourActive, darkMode, onToggleTheme }: Props) {
    const { t } = useTranslation();
    const { locale } = usePage().props as unknown as { locale?: { current?: string } };
    const user = auth?.user;
    const switchLanguage = () => {
        router.post(route('language.switch'), { locale: locale?.current === 'en' ? 'id' : 'en' }, {
            preserveScroll: true,
            onSuccess: () => window.location.reload(),
        });
    };
    const itemClass = '!h-auto min-h-11 justify-start gap-3 px-3 py-2 text-left font-normal text-[var(--m-text)]';

    return (
        <Menu as="div" className="relative shrink-0">
            <Menu.Button aria-label={t('appearance.shell.userMenu')} className="flex min-h-11 max-w-48 items-center gap-2 rounded-xl pl-1 pr-1.5 text-left transition-colors hover:bg-[var(--m-surface-muted)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--m-accent)]">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--m-accent-soft)] text-sm font-semibold text-[var(--m-accent-text)]">
                    {user?.avatar ? <img src={user.avatar} alt="" className="h-full w-full object-cover" /> : (user?.name?.charAt(0)?.toUpperCase() ?? '?')}
                </span>
                <span className="hidden min-w-0 xl:block">
                    <span className="block truncate text-sm font-semibold text-[var(--m-text)]" title={user?.name}>{user?.name}</span>
                    <span className="block truncate text-xs text-[var(--m-muted)]">{t('common.profile')}</span>
                </span>
            </Menu.Button>
            <Transition enter="transition duration-100 ease-out" enterFrom="opacity-0 translate-y-1" enterTo="opacity-100 translate-y-0" leave="transition duration-75 ease-in" leaveFrom="opacity-100" leaveTo="opacity-0">
                <Menu.Items className="absolute right-0 z-50 mt-2 w-64 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-[var(--m-border)] bg-[var(--m-surface-solid)] p-1.5 shadow-[var(--m-shadow)] focus:outline-none">
                    <div className="min-w-0 px-3 py-2.5">
                        <p className="truncate text-sm font-semibold text-[var(--m-text)]" title={user?.name}>{user?.name}</p>
                        <p className="truncate text-xs text-[var(--m-muted)]" title={user?.email}>{user?.email}</p>
                    </div>
                    <div className="my-1 h-px bg-[var(--m-border)]" />
                    <Menu.Item><Link href={route('profile.edit')} className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm text-[var(--m-text)] hover:bg-[var(--m-surface-muted)]"><IconUser size={18} aria-hidden="true" />{t('common.profile')}</Link></Menu.Item>
                    <Menu.Item><Button variant="ghost" fullWidth onClick={onOpenAppearance} className={itemClass}><IconPalette size={18} aria-hidden="true" />{t('appearance.open')}</Button></Menu.Item>
                    {onToggleTheme && <Menu.Item><Button variant="ghost" fullWidth onClick={onToggleTheme} className={itemClass}>{darkMode ? <IconSun size={18} aria-hidden="true" /> : <IconMoon size={18} aria-hidden="true" />}{darkMode ? t('common.lightMode') : t('common.darkMode')}</Button></Menu.Item>}
                    <Menu.Item><Button variant="ghost" fullWidth onClick={switchLanguage} className={itemClass}><IconLanguage size={18} aria-hidden="true" /><span className="flex-1">{t('common.changeLanguage')}</span><span className="text-xs text-[var(--m-muted)]">{(locale?.current ?? 'id').toUpperCase()}</span></Button></Menu.Item>
                    <Menu.Item disabled={tourActive}><Button variant="ghost" fullWidth onClick={onStartTour} disabled={tourActive} className={itemClass}><IconQuestionMark size={18} aria-hidden="true" />{t('tour.button')}</Button></Menu.Item>
                    <div className="my-1 h-px bg-[var(--m-border)]" />
                    <Menu.Item><Button variant="ghost" fullWidth onClick={() => router.post(route('logout'))} className="!h-auto min-h-11 justify-start gap-3 px-3 py-2 font-normal text-[var(--m-danger)]"><IconLogout size={18} aria-hidden="true" />{t('common.logout')}</Button></Menu.Item>
                </Menu.Items>
            </Transition>
        </Menu>
    );
}
