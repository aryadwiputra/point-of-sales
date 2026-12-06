import type { ReactNode } from 'react';
import { cn } from './cn';

export default function Card({
    as: Component = 'div',
    title,
    description,
    icon,
    footer,
    className,
    bodyClassName,
    children,
    ...props
}: { as?: React.ElementType; title?: ReactNode; description?: ReactNode; icon?: ReactNode; footer?: ReactNode; className?: string; bodyClassName?: string; children?: ReactNode } & Record<string, unknown>) {
    return (
        <Component className={cn('overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900', className)} {...props}>
            {title || description || icon ? (
                <div className="flex items-start gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
                    {icon ? (
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600 dark:bg-primary-950/40 dark:text-primary-300">
                            {icon}
                        </div>
                    ) : null}
                    <div className="min-w-0">
                        {title ? <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2> : null}
                        {description ? <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p> : null}
                    </div>
                </div>
            ) : null}
            <div className={cn('px-5 py-5', bodyClassName)}>{children}</div>
            {footer ? (
                <div className="border-t border-slate-200 bg-slate-50 px-5 py-3 dark:border-slate-800 dark:bg-slate-800/50">{footer}</div>
            ) : null}
        </Component>
    );
}