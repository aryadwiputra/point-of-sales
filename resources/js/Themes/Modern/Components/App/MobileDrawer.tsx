import { Dialog, DialogPanel, DialogTitle, Transition, TransitionChild } from '@headlessui/react';
import { router, usePage } from '@inertiajs/react';
import { Fragment } from 'react';
import { IconX } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';
import SidebarNav from './SidebarNav';
import { IconButton } from '@/Themes/Modern/Components/UI/Button';
import { normalizeAppearance } from '@/Themes/appearance';
import { useTheme } from '@/Context/ThemeSwitcherContext';
import { OutletMenu, type AuthShape } from './Topbar';
import Button from '@/Themes/Modern/Components/UI/Button';

export default function MobileDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
    const { t } = useTranslation();
    const appearance = normalizeAppearance(
        (usePage().props as unknown as { appearance?: Parameters<typeof normalizeAppearance>[0] }).appearance,
    );
    const activeMode = useTheme()?.mode ?? appearance.mode;
    const { auth, locale } = usePage().props as unknown as { auth?: AuthShape; locale?: { current?: string } };
    const switchLanguage = () => {
        router.post(route('language.switch'), { locale: locale?.current === 'en' ? 'id' : 'en' }, {
            preserveScroll: true,
            onSuccess: () => window.location.reload(),
        });
    };

    return (
        <Transition show={open} as={Fragment} leave="duration-150">
            <Dialog onClose={onClose} className="relative z-50 lg:hidden">
                <TransitionChild
                    as={Fragment}
                    enter="ease-out duration-200"
                    enterFrom="opacity-0"
                    enterTo="opacity-100"
                    leave="ease-in duration-150"
                    leaveFrom="opacity-100"
                    leaveTo="opacity-0"
                >
                    <div
                        className="modern-theme-tokens fixed inset-0 bg-[var(--m-overlay)]"
                        data-m-mode={activeMode}
                        data-color={appearance.color}
                        data-font={appearance.font}
                        aria-hidden="true"
                    />
                </TransitionChild>

                <div className="fixed inset-0 flex">
                    <TransitionChild
                        as={Fragment}
                        enter="ease-out duration-200"
                        enterFrom="-translate-x-full"
                        enterTo="translate-x-0"
                        leave="ease-in duration-150"
                        leaveFrom="translate-x-0"
                        leaveTo="-translate-x-full"
                    >
                        <DialogPanel
                            className="modern-theme-tokens flex h-full w-[19rem] max-w-[86vw] flex-col border-r border-[var(--m-border)] bg-[var(--m-surface-solid)] shadow-[var(--m-shadow)]"
                            data-m-mode={activeMode}
                            data-color={appearance.color}
                            data-font={appearance.font}
                        >
                            <div className="flex items-center justify-between border-b border-[var(--m-border)] px-4 py-3">
                                <DialogTitle className="text-sm font-semibold text-[var(--m-text)]">
                                    {t('appearance.shell.navigation')}
                                </DialogTitle>
                                <IconButton label={t('common.closeMenu')} variant="ghost" size="sm" onClick={onClose}>
                                    <IconX size={18} aria-hidden="true" />
                                </IconButton>
                            </div>
                            <div className="flex items-center justify-between gap-2 border-b border-[var(--m-border)] p-4">
                                <OutletMenu auth={auth} mobile />
                                <Button variant="ghost" onClick={switchLanguage} className="sm:hidden">
                                    {t('common.changeLanguage')} ({locale?.current?.toUpperCase() ?? 'ID'})
                                </Button>
                            </div>
                            <div className="min-h-0 flex-1">
                                <SidebarNav onNavigate={onClose} />
                            </div>
                        </DialogPanel>
                    </TransitionChild>
                </div>
            </Dialog>
        </Transition>
    );
}
