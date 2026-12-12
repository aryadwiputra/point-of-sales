import { useId } from 'react';
import { IconSearch, IconX } from '@tabler/icons-react';
import { cn } from '@/Components/UI/cn';
import { Input } from '@/Themes/Modern/Components/UI/Field';
import { useTranslation } from 'react-i18next';

type SearchInputProps = {
    value?: string;
    id?: string;
    onChange?: (event: { target: { value: string } }) => void;
    onClear?: () => void;
    label?: React.ReactNode;
    placeholder?: string;
    className?: string;
    inputClassName?: string;
};

export default function SearchInput({
    value,
    onChange,
    onClear,
    label,
    placeholder,
    className,
    inputClassName,
    ...props
}: SearchInputProps) {
    const { t } = useTranslation();
    const generatedId = useId();
    const controlId = props.id ?? generatedId;

    const clear = () => {
        if (onClear) {
            onClear();
            return;
        }

        onChange?.({ target: { value: '' } });
    };

    return (
        <div className={cn('space-y-1.5', className)}>
            {label ? (
                <label htmlFor={controlId} className="block text-sm font-medium text-[var(--m-text)]">
                    {label}
                </label>
            ) : null}
            <div className="relative">
                <IconSearch
                    size={18}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--m-faint)]"
                />
                <Input
                    {...props}
                    id={controlId}
                    type="search"
                    value={value}
                    onChange={onChange}
                    placeholder={placeholder ?? t('common.placeholders.search')}
                    aria-label={label ? undefined : props['aria-label'] ?? placeholder}
                    className={cn('h-11 pl-9', value ? 'pr-9' : '', inputClassName)}
                />
                {value ? (
                    <button
                        type="button"
                        onClick={clear}
                        aria-label={t('common.a11y.clearSearch')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[var(--m-faint)] transition hover:bg-[var(--m-surface-muted)] hover:text-[var(--m-text)]"
                    >
                        <IconX size={16} aria-hidden="true" />
                    </button>
                ) : null}
            </div>
        </div>
    );
}
