import { cn } from './cn';

export default function Label({ className, required = false, children, ...props }) {
    return (
        <label className={cn('block text-sm font-medium text-slate-700 dark:text-slate-300', className)} {...props}>
            {children}
            {required && (
                <span className="ml-0.5 text-danger-600" aria-hidden="true">
                    *
                </span>
            )}
        </label>
    );
}