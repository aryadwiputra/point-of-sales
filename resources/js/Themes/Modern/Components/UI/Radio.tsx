import type { InputHTMLAttributes } from 'react';
import { cn } from '@/Components/UI/cn';

type RadioProps = InputHTMLAttributes<HTMLInputElement> & { className?: string; invalid?: boolean };

export default function Radio({ className, invalid = false, ...props }: RadioProps) {
    return (
        <input
            type="radio"
            {...props}
            aria-invalid={invalid || undefined}
            className={cn(
                'h-4 w-4 border-[var(--m-border-strong)] accent-[var(--m-accent)] focus:ring-2 focus:ring-[var(--m-accent)]/30 disabled:cursor-not-allowed disabled:opacity-50',
                invalid && 'border-[var(--m-danger)]',
                className,
            )}
        />
    );
}