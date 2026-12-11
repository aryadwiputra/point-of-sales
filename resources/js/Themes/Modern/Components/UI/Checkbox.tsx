import type { InputHTMLAttributes } from 'react';
import { cn } from '@/Components/UI/cn';

export default function Checkbox({
    className,
    label,
    ...props
}: InputHTMLAttributes<HTMLInputElement> & { label?: string }) {
    return (
        <label className={cn('inline-flex cursor-pointer items-center gap-2', className)}>
            <input
                {...props}
                type="checkbox"
                className="h-4 w-4 rounded border-[var(--m-border-strong)] bg-[var(--m-surface-solid)] accent-[var(--m-accent)]"
            />
            {label && <span className="text-sm text-[var(--m-muted)]">{label}</span>}
        </label>
    );
}
