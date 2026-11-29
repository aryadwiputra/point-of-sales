import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Select from './Select';

describe('Select', () => {
    it('renders its options and applies full width by default', () => {
        render(
            <Select aria-label="Gudang" defaultValue="1">
                <option value="1">Gudang 1</option>
            </Select>,
        );

        const select = screen.getByRole('combobox', { name: 'Gudang' });
        expect(select).toHaveClass('w-full');
        expect(screen.getByRole('option', { name: 'Gudang 1' })).toBeInTheDocument();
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
});