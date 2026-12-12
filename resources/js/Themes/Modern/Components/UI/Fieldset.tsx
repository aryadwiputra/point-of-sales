import type { ReactNode } from 'react';
import { cn } from '@/Components/UI/cn';

export default function Fieldset({
    legend,
    description,
    error,
    className,
    children,
}: {
    legend?: ReactNode;
    description?: ReactNode;
    error?: ReactNode;
    className?: string;
    children?: ReactNode;
}) {
    return (
        <fieldset className={cn('space-y-3', className)}>
            {legend ? (
                <legend className="text-sm font-medium text-[var(--m-text)]">{legend}</legend>
            ) : null}
            {description ? (
                <p className="text-xs text-[var(--m-muted)]">{description}</p>
            ) : null}
            {children}
            {error ? <p className="text-xs font-medium text-[var(--m-danger)]">{error}</p> : null}
        </fieldset>
    );
}

