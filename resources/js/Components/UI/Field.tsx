import { Children, cloneElement, useId } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { cn } from './cn';
import FieldError from './FieldError';
import Label from './Label';

export default function Field({ id, label, error, hint, required = false, className, children }: { id?: string; label?: ReactNode; error?: ReactNode; hint?: ReactNode; required?: boolean; className?: string; children: ReactElement<{ id?: string; 'aria-describedby'?: string; [key: string]: unknown }> }) {
    const generatedId = useId();
    const child = Children.only(children);
    const controlId = child.props.id ?? id ?? generatedId;
    const hintId = hint ? `${controlId}-hint` : undefined;
    const errorId = error ? `${controlId}-error` : undefined;
    const describedBy = [child.props['aria-describedby'], hintId, errorId].filter(Boolean).join(' ') || undefined;

    return (
        <div className={cn('space-y-1.5', className)}>
            <Label htmlFor={controlId} required={required}>
                {label}
            </Label>
            {cloneElement(child, {
                id: controlId,
                invalid: Boolean(error),
                'aria-describedby': describedBy,
            })}
            {hint && (
                <p id={hintId} className="text-xs text-slate-500">
                    {hint}
                </p>
            )}
            <FieldError id={errorId}>{error}</FieldError>
        </div>
    );
}