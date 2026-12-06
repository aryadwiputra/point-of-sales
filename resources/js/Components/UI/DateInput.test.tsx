import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import DateInput from './DateInput';
import DateTimeInput from './DateTimeInput';
import Radio from './Radio';

describe('date and radio controls', () => {
    it('selects a date from the calendar and forwards the value', () => {
        const onChange = vi.fn();
        render(<DateInput aria-label="Tanggal" value="2026-11-15" onChange={onChange} />);

        fireEvent.click(screen.getByLabelText('Tanggal'));
        fireEvent.click(screen.getByRole('button', { name: '20' }));

        expect(onChange).toHaveBeenCalledWith(
            expect.objectContaining({ target: expect.objectContaining({ value: '2026-11-20' }) }),
        );
    });

    it('navigates days with arrow keys', () => {
        render(<DateInput aria-label="Tanggal" value="2026-11-15" />);

        fireEvent.click(screen.getByLabelText('Tanggal'));

        const selected = screen.getByRole('button', { name: '15' });
        expect(selected).toHaveAttribute('aria-selected', 'true');

        fireEvent.keyDown(selected, { key: 'ArrowRight' });
        expect(document.activeElement).toBe(screen.getByRole('button', { name: '16' }));

        fireEvent.keyDown(screen.getByRole('button', { name: '16' }), { key: 'ArrowDown' });
        expect(document.activeElement).toBe(screen.getByRole('button', { name: '23' }));
    });

    it('shows the date and time for a datetime value', () => {
        render(<DateTimeInput aria-label="Waktu" value="2026-11-29T14:30" />);

        expect(screen.getByLabelText('Waktu')).toHaveTextContent('29 Nov 2026');
        expect(screen.getByLabelText('Waktu')).toHaveTextContent('14:30');
    });

    it('renders an accessible radio input', () => {
        render(<Radio aria-label="Pilihan" value="a" />);
        expect(screen.getByLabelText('Pilihan')).toHaveAttribute('type', 'radio');
    });
});
