import { IconCalendar, IconChevronLeft, IconChevronRight, IconX } from '@tabler/icons-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from './cn';
import Input from './Input';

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
const weekdayLabels = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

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
    placeholder = 'Pilih tanggal',
    mode = 'date',
    ...props
}: DateInputProps) {
    const isControlled = value !== undefined;
    const [internalValue, setInternalValue] = useState(defaultValue ?? '');
    const currentValue = String(isControlled ? (value ?? '') : internalValue);
    const selectedDate = parseDate(currentValue);
    const selectedTime = timeOf(currentValue, mode);
    const [open, setOpen] = useState(false);
    const [viewDate, setViewDate] = useState(() => selectedDate ?? new Date());
    const rootRef = useRef(null);

    useEffect(() => {
        const next = parseDate(currentValue);
        if (next) setViewDate(new Date(next.getFullYear(), next.getMonth(), 1));
    }, [currentValue]);

    useEffect(() => {
        if (!open) return undefined;

        const handlePointerDown = (event) => {
            if (!rootRef.current?.contains(event.target)) setOpen(false);
        };
        const handleKeyDown = (event) => {
            if (event.key === 'Escape') setOpen(false);
        };

        document.addEventListener('mousedown', handlePointerDown);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handlePointerDown);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [open]);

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
        ? `${new Intl.DateTimeFormat('id-ID', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
          }).format(selectedDate)}${selectedTime ? ` ${selectedTime}` : ''}`
        : placeholder;

    const emitChange = (nextValue) => {
        if (!isControlled) setInternalValue(nextValue);
        onChange?.({
            target: { name, value: nextValue },
            currentTarget: { name, value: nextValue },
        });
    };

    const selectDay = (day) => {
        const nextDate = new Date(viewDate.getFullYear(), viewDate.getMonth(), day);
        const nextDateValue = toDateValue(nextDate);
        const nextValue = mode === 'datetime' ? `${nextDateValue}T${selectedTime || '00:00'}` : nextDateValue;
        emitChange(nextValue);
        if (mode !== 'datetime') setOpen(false);
    };

    const changeTime = (event) => {
        if (!selectedDate) return;
        emitChange(`${toDateValue(selectedDate)}T${event.target.value || '00:00'}`);
    };

    return (
        <div ref={rootRef} className="relative">
            {name && <input type="hidden" name={name} value={currentValue} />}
            <button
                {...props}
                type="button"
                id={id}
                disabled={disabled}
                aria-haspopup="dialog"
                aria-expanded={open}
                aria-invalid={invalid || undefined}
                aria-required={required || undefined}
                onClick={() => setOpen((current) => !current)}
                className={cn(
                    'flex w-full items-center justify-between gap-2 rounded-lg border bg-white px-3 py-2 text-left text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 disabled:bg-slate-50 disabled:text-slate-500 dark:bg-slate-800 dark:focus:border-primary-400 dark:disabled:bg-slate-900 dark:disabled:text-slate-500',
                    selectedDate ? 'text-slate-900 dark:text-slate-100' : 'text-slate-400',
                    invalid ? 'border-danger-400 dark:border-danger-400' : 'border-slate-300 dark:border-slate-600',
                    className,
                )}
            >
                <span className="block truncate">{displayValue}</span>
                <IconCalendar size={16} aria-hidden="true" className="shrink-0 text-slate-400" />
            </button>

            {open && (
                <div
                    role="dialog"
                    aria-label="Pilih tanggal"
                    className="absolute z-50 mt-1 w-72 rounded-xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-700 dark:bg-slate-800"
                >
                    <div className="mb-3 flex items-center justify-between gap-2">
                        <button
                            type="button"
                            aria-label="Bulan sebelumnya"
                            onClick={() =>
                                setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1))
                            }
                            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
                        >
                            <IconChevronLeft size={18} aria-hidden="true" />
                        </button>
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(viewDate)}
                        </p>
                        <button
                            type="button"
                            aria-label="Bulan berikutnya"
                            onClick={() =>
                                setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1))
                            }
                            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
                        >
                            <IconChevronRight size={18} aria-hidden="true" />
                        </button>
                    </div>

                    <div className="grid grid-cols-7 gap-1 text-center">
                        {weekdayLabels.map((label) => (
                            <span key={label} className="py-1 text-[11px] font-medium text-slate-400">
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
                                    type="button"
                                    onClick={() => selectDay(day)}
                                    className={cn(
                                        'flex h-8 items-center justify-center rounded-md text-sm transition',
                                        isSelected
                                            ? 'bg-primary-600 text-white'
                                            : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700',
                                        !isSelected && isToday && 'ring-1 ring-primary-400',
                                    )}
                                >
                                    {day}
                                </button>
                            );
                        })}
                    </div>

                    {mode === 'datetime' && (
                        <div className="mt-3 border-t border-slate-200 pt-3 dark:border-slate-700">
                            <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
                                Waktu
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

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-200 pt-3 dark:border-slate-700">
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
                                    if (mode !== 'datetime') setOpen(false);
                                }}
                                className="text-xs font-medium text-primary-600 hover:text-primary-700 dark:text-primary-400"
                            >
                                Hari ini
                            </button>
                            {selectedDate && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        emitChange('');
                                        setOpen(false);
                                    }}
                                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-danger-600 dark:text-slate-400"
                                >
                                    <IconX size={12} aria-hidden="true" />
                                    Kosongkan
                                </button>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={() => setOpen(false)}
                            className="text-xs font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                        >
                            Tutup
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}