import type { LabelHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/Components/UI/cn';

type LabelProps = LabelHTMLAttributes<HTMLLabelElement> & {
    className?: string;
    required?: boolean;
    children?: ReactNode;
};

export default function Label({ className, required = false, children, ...props }: LabelProps) {
    return (
        <label
            className={cn('block text-sm font-medium text-[var(--m-text)]', className)}
            {...props}
        >
            {children}
            {required && (
                <span className="ml-0.5 text-[var(--m-danger)]" aria-hidden="true">
                    *
                </span>
            )}
        </label>
    );
}

