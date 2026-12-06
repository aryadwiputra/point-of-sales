import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import ConfirmDialog from './ConfirmDialog';
import Modal from './Modal';

describe('Modal', () => {
    it('renders a titled dialog and closes from the close button', () => {
        const onClose = vi.fn();

        render(
            <Modal open onClose={onClose} title="Tambah Pelanggan">
                <p>Isi form</p>
            </Modal>,
        );

        expect(screen.getByRole('dialog')).toBeInTheDocument();
        expect(screen.getByText('Tambah Pelanggan')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Tutup' }));
        expect(onClose).toHaveBeenCalledOnce();
    });

    it('applies a custom class to the dialog root', () => {
        render(
            <Modal open onClose={vi.fn()} title="Cetak" className="print:hidden">
                <p>Isi</p>
            </Modal>,
        );

        expect(screen.getByRole('dialog')).toHaveClass('print:hidden');
    });

    it('runs the confirm action', () => {
        const onConfirm = vi.fn();

        render(
            <ConfirmDialog
                open
                onClose={vi.fn()}
                onConfirm={onConfirm}
                title="Hapus data?"
                description="Tindakan ini tidak bisa dibatalkan."
            />,
        );

        fireEvent.click(screen.getByRole('button', { name: 'Hapus' }));
        expect(onConfirm).toHaveBeenCalledOnce();
    });
});