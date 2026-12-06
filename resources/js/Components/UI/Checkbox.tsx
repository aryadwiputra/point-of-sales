import type { InputHTMLAttributes } from 'react';
import { cn } from './cn';

type CheckboxProps = InputHTMLAttributes<HTMLInputElement> & { className?: string; invalid?: boolean };

export default function Checkbox({ className, invalid = false, ...props }: CheckboxProps) {
    return (
        <input
            {...props}
            type="checkbox"
            aria-invalid={invalid || undefined}
            className={cn(
                'h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-2 focus:ring-primary-500/40 dark:border-slate-600 dark:bg-slate-900 dark:text-primary-500 dark:focus:ring-primary-500/40 dark:disabled:border-slate-700 dark:disabled:bg-slate-800',
                invalid && 'border-danger-400 dark:border-danger-500',
                className,
            )}
        />
    );
}