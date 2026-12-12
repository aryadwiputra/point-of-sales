import { Dialog, DialogPanel, DialogTitle, Transition, TransitionChild } from '@headlessui/react';
import { usePage } from '@inertiajs/react';
import { IconX } from '@tabler/icons-react';
import { Fragment } from 'react';
import type { ReactNode } from 'react';
import { cn } from '@/Components/UI/cn';
import { IconButton } from './Button';
import { useTranslation } from 'react-i18next';
import { normalizeAppearance } from '@/Themes/appearance';
import { useTheme } from '@/Context/ThemeSwitcherContext';

const sizes = {
    sm: 'sm:max-w-sm',
    md: 'sm:max-w-md',
    lg: 'sm:max-w-lg',
    xl: 'sm:max-w-xl',
    '2xl': 'sm:max-w-2xl',
};

export default function DialogShell({
    open,
    onClose,
    title,
    description,
    size = 'md',
    children,
    footer,
    className,
}: {
    open: boolean;
    onClose: () => void;
    title?: ReactNode;
    description?: ReactNode;
    size?: keyof typeof sizes;
    children?: ReactNode;
    footer?: ReactNode;
    className?: string;
}) {
    const { t } = useTranslation();
    const appearance = normalizeAppearance(
        (usePage().props as unknown as { appearance?: Parameters<typeof normalizeAppearance>[0] }).appearance,
    );
    const activeMode = useTheme()?.mode ?? appearance.mode;

    return (
        <Transition show={open} as={Fragment} leave="duration-150">
            <Dialog onClose={onClose} className={cn('relative z-50', className)}>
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

                <div className="fixed inset-0 overflow-y-auto p-4">
                    <div className="flex min-h-full items-center justify-center">
                        <TransitionChild
                            as={Fragment}
                            enter="ease-out duration-200"
                            enterFrom="opacity-0 translate-y-2 sm:scale-95"
                            enterTo="opacity-100 translate-y-0 sm:scale-100"
                            leave="ease-in duration-150"
                            leaveFrom="opacity-100 translate-y-0 sm:scale-100"
                            leaveTo="opacity-0 translate-y-2 sm:scale-95"
                        >
                            <DialogPanel
                                className={cn(
                                    'modern-theme-tokens w-full overflow-hidden rounded-2xl border border-[var(--m-border)] bg-[var(--m-surface-solid)] shadow-[var(--m-shadow)]',
                                    sizes[size],
                                )}
                                data-m-mode={activeMode}
                                data-color={appearance.color}
                                data-font={appearance.font}
                            >
                                <div className="flex items-start justify-between gap-4 border-b border-[var(--m-border)] px-5 py-4">
                                    <div>
                                        {title && (
                                            <DialogTitle className="text-base font-semibold text-[var(--m-text)]">
                                                {title}
                                            </DialogTitle>
                                        )}
                                        {description && (
                                            <p className="mt-1 text-sm text-[var(--m-muted)]">{description}</p>
                                        )}
                                    </div>
                                    <IconButton label={t('common.a11y.close')} variant="ghost" size="sm" onClick={onClose}>
                                        <IconX size={18} aria-hidden="true" />
                                    </IconButton>
                                </div>
                                <div className="px-5 py-4">{children}</div>
                                {footer && (
                                    <div className="flex justify-end gap-2 border-t border-[var(--m-border)] px-5 py-3">
                                        {footer}
                                    </div>
                                )}
                            </DialogPanel>
                        </TransitionChild>
                    </div>
                </div>
            </Dialog>
        </Transition>
    );
}
