import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Button, { IconButton } from './Button';

describe('Button', () => {
    it('renders its label and defaults to type button', () => {
        render(<Button>Simpan</Button>);

        const button = screen.getByRole('button', { name: 'Simpan' });
        expect(button).toBeInTheDocument();
        expect(button).toHaveAttribute('type', 'button');
    });

    it('applies the danger variant', () => {
        render(<Button variant="danger">Hapus</Button>);

        expect(screen.getByRole('button', { name: 'Hapus' })).toHaveClass('bg-danger-600');
    });

    it('disables while loading', () => {
        render(<Button loading>Simpan</Button>);

        expect(screen.getByRole('button', { name: /simpan/i })).toBeDisabled();
        expect(screen.getByRole('button', { name: /simpan/i })).toHaveAttribute('aria-busy', 'true');
    });

    it('requires an accessible label on icon-only actions', () => {
        render(
            <IconButton label="Tutup">
                <span aria-hidden="true">x</span>
            </IconButton>,
        );

        expect(screen.getByRole('button', { name: 'Tutup' })).toBeInTheDocument();
    });
});