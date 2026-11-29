import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import DateInput from './DateInput';
import DateTimeInput from './DateTimeInput';
import Radio from './Radio';

describe('date and radio controls', () => {
    it('renders a native date input and forwards changes', () => {
        const onChange = vi.fn();
        render(<DateInput aria-label="Tanggal" onChange={onChange} />);
        const input = screen.getByLabelText('Tanggal');
        expect(input).toHaveAttribute('type', 'date');
        fireEvent.change(input, { target: { value: '2026-11-29' } });
        expect(onChange).toHaveBeenCalled();
    });

    it('renders a native datetime-local input', () => {
        render(<DateTimeInput aria-label="Waktu" />);
        expect(screen.getByLabelText('Waktu')).toHaveAttribute('type', 'datetime-local');
    });

    it('renders an accessible radio input', () => {
        render(<Radio aria-label="Pilihan" value="a" />);
        expect(screen.getByLabelText('Pilihan')).toHaveAttribute('type', 'radio');
    });
});
