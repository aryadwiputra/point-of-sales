import { Popover, PopoverButton, PopoverPanel } from '@headlessui/react';
import { IconCalendar, IconChevronLeft, IconChevronRight, IconX } from '@tabler/icons-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/Components/UI/cn';
import { Input } from './Field';
import { useTranslation } from 'react-i18next';

export type DateInputProps = {
    className?: string;
    invalid?: boolean;
    value?: string;
    defaultValue?: string;
    onChange?: (event: { target: { name?: string; value: string }; currentTarget: { name?: string; value: string } }) => void;
    name?: string;
    id?: string;
    disabled?: boolean;
    required?: boolean;
    placeholder?: string;
    mode?: 'date' | 'datetime';
} & Record<string, unknown>;

function pad(value) {
    return String(value).padStart(2, '0');
}

function toDateValue(date) {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function parseDate(value) {
    if (!value) return null;
    const [year, month, day] = String(value).slice(0, 10).split('-').map(Number);
    if (!year || !month || !day) return null;
    const date = new Date(year, month - 1, day);
    return Number.isNaN(date.getTime()) ? null : date;
}

function timeOf(value, mode) {
    if (mode !== 'datetime') return '';
    const time = String(value ?? '').split('T')[1];
    return time ? time.slice(0, 5) : '00:00';
}

export default function DateInput({
    className,
    invalid = false,
    value,
    defaultValue,
    onChange,
    name,
    id,
    disabled = false,
    required = false,
    placeholder,
    mode = 'date',
    ...props
}: DateInputProps) {
    const { t, i18n } = useTranslation();
    const dateLocale = i18n.language === 'en' ? 'en-GB' : 'id-ID';
    const isControlled = value !== undefined;
    const [internalValue, setInternalValue] = useState(defaultValue ?? '');
    const currentValue = String(isControlled ? (value ?? '') : internalValue);
    const selectedDate = parseDate(currentValue);
    const selectedTime = timeOf(currentValue, mode);
    const [viewDate, setViewDate] = useState(() => selectedDate ?? new Date());
    const weekdayLabels = t('common.weekdays', { returnObjects: true }) as unknown as string[];
    const dayRefs = useRef(new Map<number, HTMLButtonElement>());

    useEffect(() => {
        const next = parseDate(currentValue);
        if (next) setViewDate(new Date(next.getFullYear(), next.getMonth(), 1));
    }, [currentValue]);

    const cells = useMemo(() => {
        const year = viewDate.getFullYear();
        const month = viewDate.getMonth();
        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();

        return Array.from({ length: 42 }, (_, index) => {
            const day = index - firstDay + 1;
            return day >= 1 && day <= daysInMonth ? day : null;
        });
    }, [viewDate]);

    const displayValue = selectedDate
        ? `${new Intl.DateTimeFormat(dateLocale, {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
          }).format(selectedDate)}${selectedTime ? ` ${selectedTime}` : ''}`
        : (placeholder ?? t('common.placeholders.date'));

    const emitChange = (nextValue) => {
        if (!isControlled) setInternalValue(nextValue);
        onChange?.({
            target: { name, value: nextValue },
            currentTarget: { name, value: nextValue },
        });
    };

    const selectDay = (day, close) => {
        const nextDate = new Date(viewDate.getFullYear(), viewDate.getMonth(), day);
        const nextDateValue = toDateValue(nextDate);
        const nextValue = mode === 'datetime' ? `${nextDateValue}T${selectedTime || '00:00'}` : nextDateValue;
        emitChange(nextValue);
        if (mode !== 'datetime') close();
    };

    const changeTime = (event) => {
        if (!selectedDate) return;
        emitChange(`${toDateValue(selectedDate)}T${event.target.value || '00:00'}`);
    };

    const handleGridKeyDown = (event) => {
        const active = (event.target as HTMLElement | null)?.closest('[data-day]') as HTMLElement | null;
        const activeDay = active?.dataset.day ? Number(active.dataset.day) : null;
        if (activeDay === null) return;

        let nextDay: number | null = null;

        if (event.key === 'ArrowLeft') nextDay = activeDay - 1;
        else if (event.key === 'ArrowRight') nextDay = activeDay + 1;
        else if (event.key === 'ArrowUp') nextDay = activeDay - 7;
        else if (event.key === 'ArrowDown') nextDay = activeDay + 7;
        else if (event.key === 'Home') nextDay = 1;
        else if (event.key === 'End') nextDay = cells.filter((day) => day !== null).length;

        if (nextDay === null) return;

        event.preventDefault();

        if (nextDay < 1 || nextDay > 42) return;

        const target = dayRefs.current.get(nextDay);
        if (target) {
            target.focus();
            target.scrollIntoView?.({ block: 'nearest' });
        }
    };

    return (
        <Popover className="relative">
            {name && <input type="hidden" name={name} value={currentValue} />}
            <PopoverButton
                {...props}
                type="button"
                id={id}
                disabled={disabled}
                aria-invalid={invalid || undefined}
                aria-required={required || undefined}
                className={cn(
                    'flex w-full items-center justify-between gap-2 rounded-xl border bg-[var(--m-surface-solid)] px-3 py-2 text-left text-sm shadow-[var(--m-shadow-soft)] transition-colors focus:border-[var(--m-accent)] focus:outline-none focus:ring-2 focus:ring-[var(--m-accent)]/20 disabled:cursor-not-allowed disabled:opacity-60',
                    selectedDate ? 'text-[var(--m-text)]' : 'text-[var(--m-faint)]',
                    invalid ? 'border-[var(--m-danger)]' : 'border-[var(--m-border-strong)]',
                    className,
                )}
            >
                <span className="block truncate">{displayValue}</span>
                <IconCalendar size={16} aria-hidden="true" className="shrink-0 text-[var(--m-muted)]" />
            </PopoverButton>

            <PopoverPanel
                anchor="bottom start"
                className="z-50 mt-1 w-72 rounded-xl border border-[var(--m-border)] bg-[var(--m-surface-solid)] p-3 shadow-[var(--m-shadow)]"
            >
                {({ close }) => (
                    <>
                        <div className="mb-3 flex items-center justify-between gap-2">
                            <button
                                type="button"
                                aria-label={t('common.a11y.previousMonth')}
                                onClick={() =>
                                    setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1))
                                }
                                className="rounded-lg p-1 text-[var(--m-muted)] hover:bg-[var(--m-surface-muted)] hover:text-[var(--m-text)]"
                            >
                                <IconChevronLeft size={18} aria-hidden="true" />
                            </button>
                            <p className="text-sm font-semibold text-[var(--m-text)]">
                                {new Intl.DateTimeFormat(dateLocale, { month: 'long', year: 'numeric' }).format(viewDate)}
                            </p>
                            <button
                                type="button"
                                aria-label={t('common.a11y.nextMonth')}
                                onClick={() =>
                                    setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1))
                                }
                                className="rounded-lg p-1 text-[var(--m-muted)] hover:bg-[var(--m-surface-muted)] hover:text-[var(--m-text)]"
                            >
                                <IconChevronRight size={18} aria-hidden="true" />
                            </button>
                        </div>

                        <div
                            role="grid"
                            aria-label={t('common.a11y.pickDate')}
                            onKeyDown={handleGridKeyDown}
                            className="grid grid-cols-7 gap-1 text-center"
                        >
                            {weekdayLabels.map((label) => (
                                <span key={label} role="columnheader" className="py-1 text-[11px] font-medium text-[var(--m-faint)]">
                                    {label}
                                </span>
                            ))}
                            {cells.map((day, index) => {
                                if (!day) return <span key={`empty-${index}`} />;
                                const date = new Date(viewDate.getFullYear(), viewDate.getMonth(), day);
                                const isSelected =
                                    selectedDate && toDateValue(selectedDate) === toDateValue(date);
                                const isToday = toDateValue(new Date()) === toDateValue(date);

                                return (
                                    <button
                                        key={toDateValue(date)}
                                        ref={(element) => {
                                            if (element) dayRefs.current.set(day, element);
                                            else dayRefs.current.delete(day);
                                        }}
                                        type="button"
                                        data-day={day}
                                        aria-selected={Boolean(isSelected)}
                                        aria-current={isToday ? 'date' : undefined}
                                        tabIndex={isSelected || isToday ? 0 : -1}
                                        onClick={() => selectDay(day, close)}
                                        className={cn(
                                            'flex h-8 items-center justify-center rounded-lg text-sm transition',
                                            isSelected
                                                ? 'bg-[var(--m-accent)] text-[var(--m-accent-contrast)]'
                                                : 'text-[var(--m-text)] hover:bg-[var(--m-surface-muted)]',
                                            !isSelected && isToday && 'ring-1 ring-[var(--m-accent)]',
                                        )}
                                    >
                                        {day}
                                    </button>
                                );
                            })}
                        </div>

                        {mode === 'datetime' && (
                            <div className="mt-3 border-t border-[var(--m-border)] pt-3">
                                <label className="mb-1 block text-xs font-medium text-[var(--m-muted)]">
                                    {t('common.labels.time')}
                                </label>
                                <Input
                                    type="time"
                                    value={selectedTime}
                                    onChange={changeTime}
                                    disabled={!selectedDate}
                                    className="h-9"
                                />
                            </div>
                        )}

                        <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--m-border)] pt-3">
                            <div className="flex items-center gap-3">
                                <button
                                    type="button"
                                    onClick={() => {
                                        const today = new Date();
                                        const todayValue = toDateValue(today);
                                        const nextValue =
                                            mode === 'datetime'
                                                ? `${todayValue}T${selectedTime || '00:00'}`
                                                : todayValue;
                                        setViewDate(new Date(today.getFullYear(), today.getMonth(), 1));
                                        emitChange(nextValue);
                                        if (mode !== 'datetime') close();
                                    }}
                                    className="text-xs font-medium text-[var(--m-accent-text)] hover:opacity-80"
                                >
                                    {t('common.labels.today')}
                                </button>
                                {selectedDate && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            emitChange('');
                                            close();
                                        }}
                                        className="inline-flex items-center gap-1 text-xs font-medium text-[var(--m-muted)] hover:text-[var(--m-danger)]"
                                    >
                                        <IconX size={12} aria-hidden="true" />
                                        {t('common.buttons.clear')}
                                    </button>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={() => close()}
                                className="text-xs font-medium text-[var(--m-muted)] hover:text-[var(--m-text)]"
                            >
                                {t('common.a11y.close')}
                            </button>
                        </div>
                    </>
                )}
            </PopoverPanel>
        </Popover>
    );
}