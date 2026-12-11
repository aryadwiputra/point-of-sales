import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/Components/UI/cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

const variants: Record<Variant, string> = {
    primary:
        'bg-[var(--m-accent)] text-[var(--m-accent-contrast)] shadow-[var(--m-shadow-soft)] hover:bg-[var(--m-accent-strong)] disabled:bg-[var(--m-border-strong)] disabled:text-[var(--m-muted)]',
    secondary:
        'border border-[var(--m-border-strong)] bg-[var(--m-surface-solid)] text-[var(--m-text)] hover:bg-[var(--m-surface-muted)] disabled:text-[var(--m-faint)]',
    ghost:
        'text-[var(--m-muted)] hover:bg-[var(--m-surface-muted)] hover:text-[var(--m-text)] disabled:text-[var(--m-faint)]',
    danger:
        'bg-[var(--m-danger)] text-white hover:opacity-90 disabled:opacity-50',
};

const sizes: Record<Size, string> = {
    sm: 'h-9 px-3 text-xs',
    md: 'h-10 px-4 text-sm',
    lg: 'h-11 px-5 text-sm',
};

export function buttonStyles({
    variant = 'primary',
    size = 'md',
    iconOnly = false,
    fullWidth = false,
    className,
}: {
    variant?: Variant;
    size?: Size;
    iconOnly?: boolean;
    fullWidth?: boolean;
    className?: string;
} = {}) {
    return cn(
        'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors disabled:cursor-not-allowed',
        variants[variant],
        sizes[size],
        iconOnly && 'px-0',
        iconOnly && size === 'sm' && 'w-9',
        iconOnly && size === 'md' && 'w-10',
        iconOnly && size === 'lg' && 'w-11',
        fullWidth && 'w-full',
        className,
    );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: Variant;
    size?: Size;
    loading?: boolean;
    iconOnly?: boolean;
    fullWidth?: boolean;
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
