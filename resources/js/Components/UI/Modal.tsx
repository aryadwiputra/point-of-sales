import { Dialog, DialogPanel, DialogTitle, Transition, TransitionChild } from '@headlessui/react';
import { IconX } from '@tabler/icons-react';
import { Fragment } from 'react';
import type { ReactNode, RefObject } from 'react';
import { cn } from './cn';
import { IconButton } from './Button';
import { useTranslation } from "react-i18next";

const sizes = {
    sm: 'sm:max-w-sm',
    md: 'sm:max-w-md',
    lg: 'sm:max-w-lg',
    xl: 'sm:max-w-xl',
    '2xl': 'sm:max-w-2xl',
    '3xl': 'sm:max-w-3xl',
};

type ModalProps = {
    open: boolean;
    onClose: () => void;
    title?: ReactNode;
    description?: ReactNode;
    size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl';
    initialFocus?: RefObject<HTMLElement | null>;
    className?: string;
    children?: ReactNode;
    footer?: ReactNode;
};

export default function Modal({
    open,
    onClose,
    title,
    description,
    size = 'md',
    initialFocus,
    className,
    children,
    footer,
}: ModalProps) {
    const { t } = useTranslation();
    return (
        <Transition show={open} as={Fragment} leave="duration-150">
            <Dialog
                onClose={onClose}
                initialFocus={initialFocus}
                className={cn('relative z-50', className)}
            >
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
                                    'w-full overflow-hidden rounded-2xl bg-white shadow-xl dark:border dark:border-slate-800 dark:bg-slate-900',
                                    sizes[size],
                                )}
                            >
                                <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
                                    <div>
                                        <DialogTitle className="text-base font-semibold text-slate-900 dark:text-slate-100">
                                            {title}
                                        </DialogTitle>
                                        {description && (
                                            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p>
                                        )}
                                    </div>
                                    <IconButton label={t("common.a11y.close")} variant="ghost" size="sm" onClick={onClose}>
                                        <IconX size={18} aria-hidden="true" />
                                    </IconButton>
                                </div>
                                <div className="px-5 py-4">{children}</div>
                                {footer && (
                                    <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-3 dark:border-slate-800">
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