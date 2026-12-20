import { useId } from 'react';
import type { ChangeEvent, ReactNode } from 'react';
import { cn } from '@/Components/UI/cn';

type SwitchProps = {
    id?: string;
    checked?: boolean;
    onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
    disabled?: boolean;
    label?: ReactNode;
    description?: ReactNode;
    className?: string;
} & Record<string, unknown>;

export default function Switch({
    id,
    checked = false,
    onChange,
    disabled = false,
    label,
    description,
    className,
    ...props
}: SwitchProps) {
    const generatedId = useId();
    const switchId = id ?? generatedId;

    return (
        <label
            htmlFor={switchId}
            className={cn(
                'inline-flex items-center gap-3',
                disabled && 'cursor-not-allowed opacity-60',
                className,
            )}
        >
            <input
                {...props}
                id={switchId}
                type="checkbox"
                role="switch"
                checked={checked}
                onChange={onChange}
                disabled={disabled}
                className="peer sr-only"
            />
            <span
                aria-hidden="true"
                className="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full bg-[var(--m-border-strong)] transition-colors peer-checked:bg-[var(--m-accent)] peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--m-accent)]/40 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-[var(--m-surface-solid)]"
            >
                <span
                    className={cn(
                        'inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform',
                        checked ? 'translate-x-6' : 'translate-x-1',
                    )}
                />
            </span>
            {label || description ? (
                <span className="min-w-0">
                    {label ? (
                        <span className="block text-sm font-medium text-[var(--m-text)]">{label}</span>
                    ) : null}
                    {description ? (
                        <span className="mt-0.5 block text-xs text-[var(--m-muted)]">{description}</span>
                    ) : null}
                </span>
            ) : null}
        </label>
    );
}