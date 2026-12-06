import { Listbox } from '@headlessui/react';
import { IconCheck, IconChevronDown } from '@tabler/icons-react';
import { Children, Fragment, isValidElement, useMemo, useState } from 'react';
import type { ButtonHTMLAttributes, ReactElement, ReactNode, SelectHTMLAttributes } from 'react';
import { cn } from './cn';

const sizes = {
    sm: 'px-2 py-1',
    md: 'px-3 py-2',
};

function collectOptions(children: ReactNode, options: { value: unknown; label: ReactNode; disabled: boolean }[] = []) {
    Children.forEach(children, (child) => {
        if (!isValidElement(child)) return;
        const element = child as ReactElement<{ children?: ReactNode; value?: unknown; disabled?: boolean }>;

        if (element.type === Fragment || element.type === 'optgroup') {
            collectOptions(element.props.children, options);
            return;
        }

        if (element.type === 'option') {
            options.push({
                value: element.props.value ?? element.props.children,
                label: element.props.children,
                disabled: Boolean(element.props.disabled),
            });
        }
    });

    return options;
}

function controlClasses({ size, fullWidth, invalid, className }) {
    return cn(
        'relative flex items-center justify-between gap-2 rounded-lg border bg-white text-left text-sm text-slate-900 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 disabled:bg-slate-50 disabled:text-slate-500 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-primary-400 dark:disabled:bg-slate-900 dark:disabled:text-slate-500',
        sizes[size] ?? sizes.md,
        fullWidth && 'w-full',
        invalid ? 'border-danger-400 dark:border-danger-400' : 'border-slate-300 dark:border-slate-600',
        className,
    );
}

type SelectProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size' | 'onChange'> & {
    className?: string;
    invalid?: boolean;
    size?: 'sm' | 'md';
    fullWidth?: boolean;
    children?: ReactNode;
    onChange?: (event: { target: { name?: string; value: string; selectedOptions?: HTMLOptionElement[] | HTMLCollectionOf<HTMLOptionElement> }; currentTarget: { name?: string; value: string } }) => void;
};

export default function Select({
    className,
    invalid = false,
    size = 'md',
    fullWidth = true,
    children,
    multiple = false,
    value,
    defaultValue,
    onChange,
    disabled,
    name,
    required,
    ...props
}: SelectProps) {
    const options = useMemo(() => collectOptions(children), [children]);
    const isControlled = value !== undefined;
    const [internalValue, setInternalValue] = useState(() =>
        defaultValue !== undefined ? String(defaultValue) : options[0] ? String(options[0].value) : '',
    );
    const currentValue = String(isControlled ? (value ?? '') : internalValue);
    const matchedOption = options.find((option) => String(option.value) === currentValue);
    const selectedOption = matchedOption ?? (isControlled && currentValue !== '' ? null : options[0]);

    if (multiple) {
        return (
            <select
                {...props}
                required={required}
                multiple
                value={value}
                defaultValue={defaultValue}
                onChange={onChange}
                disabled={disabled}
                name={name}
                aria-invalid={invalid || undefined}
                className={controlClasses({ size, fullWidth, invalid, className })}
            >
                {children}
            </select>
        );
    }

    const emitChange = (option) => {
        const nextValue = String(option.value ?? '');
        if (!isControlled) setInternalValue(nextValue);
        onChange?.({
            target: { name, value: nextValue },
            currentTarget: { name, value: nextValue },
        });
    };

    return (
        <Listbox
            value={selectedOption ?? null}
            onChange={emitChange}
            disabled={disabled}
            by={(left, right) => String(left?.value) === String(right?.value)}
        >
            {name && <input type="hidden" name={name} value={currentValue} />}
            <Listbox.Button
                {...(props as unknown as ButtonHTMLAttributes<HTMLButtonElement>)}
                role="combobox"
                aria-invalid={invalid || undefined}
                aria-required={required || undefined}
                className={controlClasses({ size, fullWidth, invalid, className })}
            >
                <span className="block truncate">{selectedOption?.label ?? ''}</span>
                <IconChevronDown size={16} aria-hidden="true" className="shrink-0 text-slate-400" />
            </Listbox.Button>
            <Listbox.Options
                anchor="bottom start"
                className="z-50 mt-1 max-h-60 w-[var(--button-width)] overflow-auto rounded-lg border border-slate-200 bg-white py-1 text-sm shadow-lg focus:outline-none dark:border-slate-700 dark:bg-slate-800"
            >
                {options.map((option, index) => (
                    <Listbox.Option
                        key={`${String(option.value)}-${index}`}
                        value={option}
                        disabled={option.disabled}
                        className={({ focus, selected }) =>
                            cn(
                                'relative cursor-pointer select-none py-2 pl-9 pr-3',
                                focus && 'bg-primary-50 text-primary-700 dark:bg-primary-950/40 dark:text-primary-200',
                                selected && 'font-medium',
                                option.disabled && 'cursor-not-allowed opacity-50',
                            )
                        }
                    >
                        {({ selected }) => (
                            <>
                                <span className="block truncate">{option.label}</span>
                                {selected && (
                                    <IconCheck
                                        size={16}
                                        aria-hidden="true"
                                        className="absolute left-3 top-2.5 text-primary-600 dark:text-primary-400"
                                    />
                                )}
                            </>
                        )}
                    </Listbox.Option>
                ))}
            </Listbox.Options>
        </Listbox>
    );
}