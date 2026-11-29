import { cn } from './cn';

export default function Radio({ className, invalid = false, ...props }) {
    return (
        <input
            type="radio"
            {...props}
            aria-invalid={invalid || undefined}
            className={cn(
                'h-4 w-4 border-slate-300 text-primary-600 focus:ring-2 focus:ring-primary-500/30 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-600 dark:bg-slate-900 dark:text-primary-500 dark:focus:ring-primary-500/30 dark:disabled:border-slate-700 dark:disabled:bg-slate-800',
                invalid && 'border-danger-400 dark:border-danger-500',
                className,
            )}
        />
    );
}
