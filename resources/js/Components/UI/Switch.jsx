import { useId } from 'react';
import { cn } from './cn';

export default function Switch({
    id,
    checked = false,
    onChange,
    disabled = false,
    label,
    description,
    className,
    ...props
}) {
    const generatedId = useId();
    const switchId = id ?? generatedId;

    return (
        <label
            htmlFor={switchId}
            className={cn('inline-flex items-center gap-3', disabled && 'cursor-not-allowed opacity-60', className)}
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
                className="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full bg-slate-300 transition peer-checked:bg-primary-600 peer-focus-visible:ring-2 peer-focus-visible:ring-primary-500 peer-focus-visible:ring-offset-2"
            >
                <span
                    className={cn(
                        'inline-block h-4 w-4 transform rounded-full bg-white shadow transition',
                        checked ? 'translate-x-6' : 'translate-x-1',
                    )}
                />
            </span>
            {label || description ? (
                <span className="min-w-0">
                    {label ? <span className="block text-sm font-medium text-slate-700">{label}</span> : null}
                    {description ? <span className="mt-0.5 block text-xs text-slate-500">{description}</span> : null}
                </span>
            ) : null}
        </label>
    );
}