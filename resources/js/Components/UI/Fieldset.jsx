import { cn } from './cn';
import FieldError from './FieldError';

export default function Fieldset({ legend, description, error, className, children }) {
    return (
        <fieldset className={cn('space-y-3', className)}>
            {legend ? (
                <legend className="text-sm font-medium text-slate-700 dark:text-slate-300">{legend}</legend>
            ) : null}
            {description ? <p className="text-xs text-slate-500 dark:text-slate-400">{description}</p> : null}
            {children}
            <FieldError>{error}</FieldError>
        </fieldset>
    );
}