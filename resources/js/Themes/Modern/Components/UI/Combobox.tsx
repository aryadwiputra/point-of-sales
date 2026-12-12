import { useState, useId } from 'react';
import { Fragment } from 'react';
import {
    Combobox as HeadlessCombobox,
    ComboboxButton,
    ComboboxInput,
    ComboboxOption,
    ComboboxOptions,
    Transition,
} from '@headlessui/react';
import { IconCheck, IconChevronDown } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/Components/UI/cn';

type ComboboxOption = Record<string, unknown> | string | number;

type ComboboxProps<T = ComboboxOption> = {
    options?: T[];
    value?: T;
    onChange?: (option: T) => void;
    displayValue?: (option: T) => string;
    filterOption?: (option: T, query: string) => boolean;
    getKey?: (option: T) => string | number;
    renderOption?: (option: T) => React.ReactNode;
    label?: string;
    placeholder?: string;
    emptyMessage?: string;
    error?: React.ReactNode;
    disabled?: boolean;
    className?: string;
    inputClassName?: string;
};

export default function Combobox<T = ComboboxOption>({
    options = [],
    value,
    onChange,
    displayValue = (option) =>
        (option as Record<string, unknown>)?.label as string ??
        (option as Record<string, unknown>)?.name as string ??
        String(option ?? ''),
    filterOption = (option, query) =>
        displayValue(option).toLowerCase().includes(query.trim().toLowerCase()),
    getKey = (option) =>
        (option as Record<string, unknown>)?.id as (string | number) ??
        (option as Record<string, unknown>)?.value as (string | number) ??
        (option as string | number),
    renderOption,
    label,
    placeholder,
    emptyMessage,
    error,
    disabled = false,
    className,
    inputClassName,
}: ComboboxProps<T>) {
    const { t } = useTranslation();
    const [query, setQuery] = useState('');
    const errorId = useId();
    const filtered = query
        ? options.filter((option) => filterOption(option, query))
        : options;

    return (
        <div className={className}>
            <HeadlessCombobox
                value={value}
                onChange={(option) => {
                    setQuery('');
                    onChange?.(option);
                }}
                onClose={() => setQuery('')}
                disabled={disabled}
            >
                <div className="relative">
                    {label ? (
                        <label
                            htmlFor={`combobox-${errorId}`}
                            className="mb-1.5 block text-sm font-medium text-[var(--m-text)]"
                        >
                            {label}
                        </label>
                    ) : null}
                    <ComboboxInput
                        id={`combobox-${errorId}`}
                        aria-label={label}
                        aria-invalid={Boolean(error) || undefined}
                        displayValue={displayValue}
                        placeholder={placeholder ?? t('common.placeholders.select')}
                        onChange={(event) => setQuery(event.target.value)}
                        className={cn(
                            'h-10 w-full rounded-xl border bg-[var(--m-surface-solid)] px-3 pr-9 text-sm text-[var(--m-text)] placeholder:text-[var(--m-faint)] transition-colors focus:border-[var(--m-accent)] focus:outline-none disabled:cursor-not-allowed disabled:opacity-60',
                            error ? 'border-[var(--m-danger)]' : 'border-[var(--m-border-strong)]',
                            inputClassName,
                        )}
                    />
                    <ComboboxButton
                        aria-label={t('common.a11y.openOptions')}
                        className="absolute inset-y-0 right-0 flex items-center px-2 text-[var(--m-muted)] hover:text-[var(--m-text)]"
                    >
                        <IconChevronDown size={18} aria-hidden="true" />
                    </ComboboxButton>
                    <Transition
                        as={Fragment}
                        leave="transition ease-in duration-100"
                        leaveFrom="opacity-100"
                        leaveTo="opacity-0"
                        afterLeave={() => setQuery('')}
                    >
                        <ComboboxOptions className="absolute z-50 mt-1 max-h-60 w-full overflow-auto rounded-xl border border-[var(--m-border)] bg-[var(--m-surface-solid)] py-1 shadow-lg">
                            {filtered.length === 0 ? (
                                <div className="px-3 py-2 text-sm text-[var(--m-muted)]">
                                    {emptyMessage ?? t('common.labels.noResults')}
                                </div>
                            ) : (
                                filtered.map((option) => (
                                    <ComboboxOption
                                        key={String(getKey(option))}
                                        value={option}
                                        className="flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-sm text-[var(--m-text)] data-[focus]:bg-[var(--m-surface-tint)] data-[focus]:text-[var(--m-accent-text)]"
                                    >
                                        {({ selected }) => (
                                            <>
                                                <span className="min-w-0 truncate">
                                                    {renderOption ? renderOption(option) : displayValue(option)}
                                                </span>
                                                {selected ? (
                                                    <IconCheck size={16} aria-hidden="true" className="shrink-0" />
                                                ) : null}
                                            </>
                                        )}
                                    </ComboboxOption>
                                ))
                            )}
                        </ComboboxOptions>
                    </Transition>
                </div>
            </HeadlessCombobox>
            {error ? (
                <p id={errorId} className="mt-1 text-xs font-medium text-[var(--m-danger)]">
                    {error}
                </p>
            ) : null}
        </div>
    );
}
