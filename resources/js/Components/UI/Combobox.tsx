import {
    Combobox as HeadlessCombobox,
    ComboboxButton,
    ComboboxInput,
    ComboboxOption,
    ComboboxOptions,
    Transition,
} from '@headlessui/react';
import { IconCheck, IconChevronDown } from '@tabler/icons-react';
import { Fragment, useId, useState } from 'react';
import { cn } from './cn';
import FieldError from './FieldError';
import { useTranslation } from "react-i18next";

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
    displayValue = (option) => (option as Record<string, unknown>)?.label as string ?? (option as Record<string, unknown>)?.name as string ?? String(option ?? ''),
    filterOption = (option, query) =>
        displayValue(option).toLowerCase().includes(query.trim().toLowerCase()),
    getKey = (option) => (option as Record<string, unknown>)?.id as (string | number) ?? (option as Record<string, unknown>)?.value as (string | number) ?? (option as string | number),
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
    const filtered = query ? options.filter((option) => filterOption(option, query)) : options;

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
                    <ComboboxInput
                        aria-label={label}
                        aria-invalid={Boolean(error) || undefined}
                        aria-describedby={error ? errorId : undefined}
                        displayValue={displayValue}
                        placeholder={placeholder ?? t("common.placeholders.select")}
                        onChange={(event) => setQuery(event.target.value)}
                        className={cn(
                            'block w-full rounded-lg border bg-white px-3 py-2 pr-9 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 disabled:bg-slate-50 disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-primary-500 dark:focus:ring-primary-500/30 dark:disabled:border-slate-800 dark:disabled:bg-slate-900 dark:disabled:text-slate-500',
                            error ? 'border-danger-400 dark:border-danger-500' : 'border-slate-300',
                            inputClassName,
                        )}
                    />
                    <ComboboxButton
                        aria-label={t("common.a11y.openOptions")}
                        className="absolute inset-y-0 right-0 flex items-center px-2 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300"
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
                        <ComboboxOptions className="absolute z-50 mt-1 max-h-60 w-full overflow-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-900">
                            {filtered.length === 0 ? (
                                <div className="px-3 py-2 text-sm text-slate-500 dark:text-slate-400">{emptyMessage ?? t("common.labels.noResults")}</div>
                            ) : (
                                filtered.map((option) => (
                                    <ComboboxOption
                                        key={getKey(option)}
                                        value={option}
                                        className="flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-sm text-slate-700 data-[focus]:bg-primary-50 data-[focus]:text-primary-700 dark:text-slate-200 dark:data-[focus]:bg-primary-950/40 dark:data-[focus]:text-primary-300"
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
            <FieldError id={errorId}>{error}</FieldError>
        </div>
    );
}