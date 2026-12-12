import type { TextareaHTMLAttributes } from 'react';
import { cn } from '@/Components/UI/cn';

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & { className?: string; invalid?: boolean };

export default function Textarea({ className, invalid = false, rows = 3, ...props }: TextareaProps) {
    return (
        <textarea
            {...props}
            rows={rows}
            aria-invalid={invalid || undefined}
            className={cn(
                'block w-full rounded-xl border bg-[var(--m-surface-solid)] px-3 py-2 text-sm text-[var(--m-text)] shadow-[var(--m-shadow-soft)] placeholder:text-[var(--m-faint)] transition-colors focus:border-[var(--m-accent)] focus:outline-none focus:ring-2 focus:ring-[var(--m-accent)]/20 disabled:cursor-not-allowed disabled:opacity-60',
                invalid ? 'border-[var(--m-danger)]' : 'border-[var(--m-border-strong)]',
                className,
            )}
        />
    );
}