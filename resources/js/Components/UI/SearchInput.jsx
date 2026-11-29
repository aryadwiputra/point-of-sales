import { IconSearch, IconX } from '@tabler/icons-react';
import { cn } from './cn';
import Input from './Input';

export default function SearchInput({
    value,
    onChange,
    onClear,
    label,
    placeholder = 'Cari...',
    className,
    inputClassName,
    ...props
}) {
    const clear = () => {
        if (onClear) {
            onClear();
            return;
        }

        onChange?.({ target: { value: '' } });
    };

    return (
        <div className={cn('relative', className)}>
            <IconSearch
                size={18}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <Input
                {...props}
                type="search"
                value={value}
                onChange={onChange}
                placeholder={placeholder}
                aria-label={label ?? props['aria-label'] ?? placeholder}
                className={cn('pl-9', value ? 'pr-9' : '', inputClassName)}
            />
            {value ? (
                <button
                    type="button"
                    onClick={clear}
                    aria-label="Bersihkan pencarian"
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                >
                    <IconX size={16} aria-hidden="true" />
                </button>
            ) : null}
        </div>
    );
}