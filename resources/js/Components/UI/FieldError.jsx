import { cn } from './cn';

export default function FieldError({ id, className, children }) {
    if (!children) {
        return null;
    }

    return (
        <p id={id} role="alert" className={cn('text-xs text-danger-600', className)}>
            {children}
        </p>
    );
}