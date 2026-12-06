import type { ReactNode } from 'react';
import { cn } from './cn';

export default function FieldError({ id, className, children }: { id?: string; className?: string; children?: ReactNode }) {
    if (!children) {
        return null;
    }

    return (
        <p id={id} role="alert" className={cn('text-xs text-danger-600', className)}>
            {children}
        </p>
    );
}