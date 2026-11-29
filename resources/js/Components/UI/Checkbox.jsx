import { cn } from './cn';

export default function Checkbox({ className, invalid = false, ...props }) {
    return (
        <input
            {...props}
            type="checkbox"
            aria-invalid={invalid || undefined}
            className={cn(
                'h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-2 focus:ring-primary-500/40',
                invalid && 'border-danger-400',
                className,
            )}
        />
    );
}