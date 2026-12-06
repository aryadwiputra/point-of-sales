import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from './cn';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'none' | 'sm' | 'md' | 'lg';

const variants = {
    primary: 'bg-primary-600 text-white hover:bg-primary-700 disabled:bg-primary-300',
    secondary: 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 dark:disabled:text-slate-500',
    ghost: 'text-slate-600 hover:bg-slate-100 disabled:text-slate-400 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100 dark:disabled:text-slate-500',
    danger: 'bg-danger-600 text-white hover:bg-danger-700 disabled:bg-danger-300',
};

const sizes = {
    none: '',
    sm: 'h-8 px-3 text-xs',
    md: 'h-10 px-4 text-sm',
    lg: 'h-11 px-5 text-sm',
};

export function buttonStyles({ variant = 'primary', size = 'md', iconOnly = false, fullWidth = false, className }: { variant?: ButtonVariant; size?: ButtonSize; iconOnly?: boolean; fullWidth?: boolean; className?: string } = {}) {
    return cn(
        'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed',
        variants[variant],
        sizes[size],
        iconOnly && 'px-0',
        iconOnly && size === 'sm' && 'w-8',
        iconOnly && size === 'md' && 'w-10',
        iconOnly && size === 'lg' && 'w-11',
        fullWidth && 'w-full',
        className,
    );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: ButtonVariant;
    size?: ButtonSize;
    loading?: boolean;
    iconOnly?: boolean;
    fullWidth?: boolean;
    className?: string;
    children?: ReactNode;
};

export default function Button({
    variant = 'primary',
    size = 'md',
    loading = false,
    iconOnly = false,
    fullWidth = false,
    className,
    children,
    disabled = false,
    type = 'button',
    ...props
}: ButtonProps) {

    return (
        <button
            {...props}
            type={type}
            disabled={disabled || loading}
            aria-busy={loading || undefined}
            className={buttonStyles({ variant, size, iconOnly, fullWidth, className })}
        >
            {loading && (
                <span
                    aria-hidden="true"
                    className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
                />
            )}
            {children}
        </button>
    );
}

export function IconButton({ label, children, ...props }: { label: string; children?: ReactNode } & ButtonProps) {
    return (
        <Button {...props} iconOnly aria-label={label}>
            {children}
        </Button>
    );
}