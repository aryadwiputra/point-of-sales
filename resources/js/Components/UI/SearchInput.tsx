import { useId } from 'react';
import { IconSearch, IconX } from '@tabler/icons-react';
import { cn } from './cn';
import Input from './Input';
import Label from './Label';
import { useTranslation } from "react-i18next";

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
                <Label htmlFor={controlId} className="dark:text-slate-300">
                    {label}
                </Label>
            ) : null}
            <div className="relative">
                <IconSearch
                    size={18}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <Input
                    {...props}
                    id={controlId}
                    type="search"
                    value={value}
                    onChange={onChange}
                    placeholder={placeholder ?? t("common.placeholders.search")}
                    aria-label={
                        label
                            ? undefined
                            : props['aria-label'] ?? placeholder
                    }
                    className={cn(
                        'h-11 pl-9',
                        value ? 'pr-9' : '',
                        inputClassName
                    )}
                />
                {value ? (
                    <button
                        type="button"
                        onClick={clear}
                        aria-label={t("common.a11y.clearSearch")}
                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    >
                        <IconX size={16} aria-hidden="true" />
                    </button>
                ) : null}
            </div>
        </div>
    );
}