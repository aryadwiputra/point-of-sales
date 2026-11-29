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
}) {
    return (
        <Component className={cn('overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm', className)} {...props}>
            {title || description || icon ? (
                <div className="flex items-start gap-3 border-b border-slate-200 px-5 py-4">
                    {icon ? (
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                            {icon}
                        </div>
                    ) : null}
                    <div className="min-w-0">
                        {title ? <h2 className="text-base font-semibold text-slate-900">{title}</h2> : null}
                        {description ? <p className="mt-1 text-sm text-slate-500">{description}</p> : null}
                    </div>
                </div>
            ) : null}
            <div className={cn('px-5 py-5', bodyClassName)}>{children}</div>
            {footer ? (
                <div className="border-t border-slate-200 bg-slate-50 px-5 py-3">{footer}</div>
            ) : null}
        </Component>
    );
}