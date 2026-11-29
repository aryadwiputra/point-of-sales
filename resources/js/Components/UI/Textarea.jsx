import { cn } from './cn';

export default function Textarea({ className, invalid = false, rows = 3, ...props }) {
    return (
        <textarea
            {...props}
            rows={rows}
            aria-invalid={invalid || undefined}
            className={cn(
                'block w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 disabled:bg-slate-50 disabled:text-slate-500',
                invalid ? 'border-danger-400' : 'border-slate-300',
                className,
            )}
        />
    );
}