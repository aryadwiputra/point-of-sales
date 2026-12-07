import { Dialog, DialogPanel, DialogTitle, Transition, TransitionChild } from '@headlessui/react';
import { IconX } from '@tabler/icons-react';
import { Fragment } from 'react';
import type { ReactNode } from 'react';
import { cn } from './cn';
import { IconButton } from './Button';
import { useTranslation } from "react-i18next";

const sizes = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
};

type DrawerProps = {
    open: boolean;
    onClose: () => void;
    title?: ReactNode;
    description?: ReactNode;
    size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
    side?: 'left' | 'right';
    className?: string;
    children?: ReactNode;
    footer?: ReactNode;
};

export default function Drawer({
    open,
    onClose,
    title,
    description,
    size = 'md',
    side = 'right',
    className,
    children,
    footer,
}: DrawerProps) {
    const { t } = useTranslation();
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
                    <div className="fixed inset-0 bg-slate-900/50" aria-hidden="true" />
                </TransitionChild>

                <div className="fixed inset-0 overflow-hidden">
                    <div className={cn('absolute inset-0 flex', side === 'left' ? 'justify-start' : 'justify-end')}>
                        <TransitionChild
                            as={Fragment}
                            enter="transform transition ease-out duration-200"
                            enterFrom={side === 'left' ? '-translate-x-full' : 'translate-x-full'}
                            enterTo="translate-x-0"
                            leave="transform transition ease-in duration-150"
                            leaveFrom="translate-x-0"
                            leaveTo={side === 'left' ? '-translate-x-full' : 'translate-x-full'}
                        >
                            <DialogPanel
                                className={cn(
                                    'flex h-full w-full flex-col bg-white shadow-xl dark:bg-slate-900',
                                    side === 'left' ? 'dark:border-r dark:border-slate-800' : 'dark:border-l dark:border-slate-800',
                                    sizes[size] ?? sizes.md,
                                )}
                            >
                                <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
                                    <div>
                                        <DialogTitle className="text-base font-semibold text-slate-900 dark:text-slate-100">
                                            {title}
                                        </DialogTitle>
                                        {description ? (
                                            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p>
                                        ) : null}
                                    </div>
                                    <IconButton label={t("common.a11y.close")} variant="ghost" size="sm" onClick={onClose}>
                                        <IconX size={18} aria-hidden="true" />
                                    </IconButton>
                                </div>
                                <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
                                {footer ? (
                                    <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-3 dark:border-slate-800">
                                        {footer}
                                    </div>
                                ) : null}
                            </DialogPanel>
                        </TransitionChild>
                    </div>
                </div>
            </Dialog>
        </Transition>
    );
}