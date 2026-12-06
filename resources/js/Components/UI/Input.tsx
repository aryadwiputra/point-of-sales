import type { InputHTMLAttributes, Ref } from 'react';
import { cn } from './cn';

type InputProps = InputHTMLAttributes<HTMLInputElement> & { className?: string; invalid?: boolean; ref?: Ref<HTMLInputElement> };

export default function Input({ className, invalid = false, ref, ...props }: InputProps) {
    return (
        <input
            ref={ref}
            {...props}
            aria-invalid={invalid || undefined}
            className={cn(
                'block w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 disabled:bg-slate-50 disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-primary-500 dark:focus:ring-primary-500/30 dark:disabled:border-slate-800 dark:disabled:bg-slate-900 dark:disabled:text-slate-500',
                invalid ? 'border-danger-400 dark:border-danger-500' : 'border-slate-300',
                className,
            )}
        />
    );
}