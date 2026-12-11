import { forwardRef } from 'react';
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react';
import { cn } from '@/Components/UI/cn';

const controlClasses =
    'h-10 w-full rounded-xl border border-[var(--m-border-strong)] bg-[var(--m-surface-solid)] px-3 text-sm text-[var(--m-text)] placeholder:text-[var(--m-faint)] transition-colors focus:border-[var(--m-accent)] disabled:cursor-not-allowed disabled:opacity-60';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
    function Input({ className, ...props }, ref) {
        return <input ref={ref} {...props} className={cn(controlClasses, className)} />;
    },
);

export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
    return (
        <select {...props} className={cn(controlClasses, 'pr-8', className)}>
            {children}
        </select>
    );
}

export function Field({
    label,
    hint,
    error,
    htmlFor,
    children,
}: {
    label: ReactNode;
    hint?: ReactNode;
    error?: ReactNode;
    htmlFor?: string;
    children: ReactNode;
}) {
    return (
        <div className="space-y-1.5">
            <label htmlFor={htmlFor} className="block text-sm font-medium text-[var(--m-text)]">
                {label}
            </label>
            {children}
            {hint && <p className="text-xs leading-relaxed text-[var(--m-muted)]">{hint}</p>}
            {error && <p className="text-xs font-medium text-[var(--m-danger)]">{error}</p>}
        </div>
    );
}
