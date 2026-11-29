import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import Select from './Select';

describe('Select', () => {
    it('renders the selected option and applies full width by default', () => {
        render(
            <Select aria-label="Gudang" defaultValue="1">
                <option value="1">Gudang 1</option>
            </Select>,
        );

        const select = screen.getByRole('combobox', { name: 'Gudang' });
        expect(select).toHaveClass('w-full');
        expect(select).toHaveTextContent('Gudang 1');
    });

    it('opens the listbox and emits a change event', () => {
        const onChange = vi.fn();
        render(
            <Select aria-label="Gudang" defaultValue="1" onChange={onChange}>
                <option value="1">Gudang 1</option>
                <option value="2">Gudang 2</option>
            </Select>,
        );

        fireEvent.click(screen.getByRole('combobox', { name: 'Gudang' }));
        fireEvent.click(screen.getByRole('option', { name: 'Gudang 2' }));

        expect(onChange).toHaveBeenCalledWith(
            expect.objectContaining({ target: expect.objectContaining({ value: '2' }) }),
        );
    });

    it('supports compact sizing without forcing full width', () => {
        render(
            <Select aria-label="Per halaman" size="sm" fullWidth={false}>
                <option value="10">10</option>
            </Select>,
        );

        const select = screen.getByRole('combobox', { name: 'Per halaman' });
        expect(select).toHaveClass('px-2');
        expect(select).not.toHaveClass('w-full');
    });

    it('marks invalid fields for assistive technology', () => {
        render(
            <Select aria-label="Kategori" invalid>
                <option value="">Pilih</option>
            </Select>,
        );

        expect(screen.getByRole('combobox', { name: 'Kategori' })).toHaveAttribute(
            'aria-invalid',
            'true',
        );
    });

    it('exposes required as aria-required on the custom trigger', () => {
        render(
            <Select aria-label="Kategori" required>
                <option value="">Pilih</option>
            </Select>,
        );

        const select = screen.getByRole('combobox', { name: 'Kategori' });
        expect(select).toHaveAttribute('aria-required', 'true');
        expect(select).not.toHaveAttribute('required');
    });

    it('renders blank when a controlled value matches no option', () => {
        render(
            <Select aria-label="Kategori" value="missing">
                <option value="1">Kategori 1</option>
            </Select>,
        );

        expect(screen.getByRole('combobox', { name: 'Kategori' })).not.toHaveTextContent(
            'Kategori 1',
        );
    });
});
