import type { ReactNode } from 'react';
import { IconInbox } from '@tabler/icons-react';
import type { IconProps } from '@tabler/icons-react';
import { cn } from '@/Components/UI/cn';
import { useTranslation } from 'react-i18next';

export default function EmptyState({
    icon: Icon = IconInbox,
    title,
    description,
    action,
    className,
    children,
}: {
    icon?: React.ComponentType<IconProps>;
    title?: ReactNode;
    description?: ReactNode;
    action?: ReactNode;
    className?: string;
    children?: ReactNode;
}) {
    const { t } = useTranslation();

    return (
        <div className={cn('flex flex-col items-center justify-center px-6 py-12 text-center', className)}>
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--m-surface-muted)] text-[var(--m-muted)]">
                <Icon size={24} aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-[var(--m-text)]">{title ?? t('common.labels.noDataYet')}</h3>
            {description ? <p className="mt-1 max-w-sm text-sm text-[var(--m-muted)]">{description}</p> : null}
            {children}
            {action ? <div className="mt-4">{action}</div> : null}
        </div>
    );
}