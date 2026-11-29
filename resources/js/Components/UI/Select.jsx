import { cn } from './cn';

const sizes = {
    sm: 'px-2 py-1',
    md: 'px-3 py-2',
};

export default function Select({
    className,
    invalid = false,
    size = 'md',
    fullWidth = true,
    children,
    ...props
}) {
    return (
        <select
            {...props}
            aria-invalid={invalid || undefined}
            className={cn(
                'block rounded-lg border bg-white text-sm text-slate-900 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 disabled:bg-slate-50 disabled:text-slate-500 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-primary-400 dark:disabled:bg-slate-900 dark:disabled:text-slate-500',
                sizes[size] ?? sizes.md,
                fullWidth && 'w-full',
                invalid ? 'border-danger-400 dark:border-danger-400' : 'border-slate-300 dark:border-slate-600',
                className,
            )}
        >
            {children}
        </select>
    );
}