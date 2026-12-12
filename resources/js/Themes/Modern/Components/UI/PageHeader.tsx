import type { ReactNode } from 'react';
import { cn } from '@/Components/UI/cn';

export default function PageHeader({
    title,
    description,
    actions,
    eyebrow,
    className,
    children,
}: {
    title: ReactNode;
    description?: ReactNode;
    actions?: ReactNode;
    eyebrow?: ReactNode;
    className?: string;
    children?: ReactNode;
}) {
    return (
        <div className={cn('flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between', className)}>
            <div className="min-w-0">
                {eyebrow && (
                    <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--m-muted)]">
                        {eyebrow}
                    </p>
                )}
                <h1 className="text-2xl font-semibold tracking-tight text-[var(--m-text)] sm:text-[1.75rem]">
                    {title}
                </h1>
                {description && (
                    <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--m-muted)]">{description}</p>
                )}
                {children}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
    );
}
