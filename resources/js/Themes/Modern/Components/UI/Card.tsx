import { forwardRef } from 'react';
import type { ReactNode, Ref } from 'react';
import { cn } from '@/Components/UI/cn';

function Card({
    title,
    description,
    action,
    children,
    className,
    bodyClassName,
    ref,
}: {
    title?: ReactNode;
    description?: ReactNode;
    action?: ReactNode;
    children?: ReactNode;
    className?: string;
    bodyClassName?: string;
    ref?: Ref<HTMLElement>;
}) {
    return (
        <section
            ref={ref}
            className={cn(
                'overflow-hidden rounded-2xl border border-[var(--m-border)] bg-[var(--m-surface-solid)] shadow-[var(--m-shadow-soft)]',
                className,
            )}
        >
            {(title || description || action) && (
                <div className="m-card-header flex items-start justify-between gap-3 border-b border-[var(--m-border)] px-5 py-4">
                    <div className="min-w-0">
                        {title && (
                            <h2 className="text-sm font-semibold tracking-tight text-[var(--m-text)]">{title}</h2>
                        )}
                        {description && <p className="mt-1 text-xs text-[var(--m-muted)]">{description}</p>}
                    </div>
                    {action}
                </div>
            )}
            <div className={cn('m-card-body p-5', bodyClassName)}>{children}</div>
        </section>
    );
}

export default forwardRef(Card);
