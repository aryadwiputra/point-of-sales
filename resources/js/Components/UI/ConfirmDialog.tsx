import type { ReactNode } from 'react';
import Button from './Button';
import Modal from './Modal';

type ConfirmDialogProps = {
    open: boolean;
    onClose: () => void;
    onConfirm?: () => void;
    title?: string;
    description?: ReactNode;
    confirmLabel?: string;
    cancelLabel?: string;
    variant?: 'danger' | 'primary' | 'secondary' | 'ghost';
    loading?: boolean;
};

export default function ConfirmDialog({
    open,
    onClose,
    onConfirm,
    title = 'Konfirmasi',
    description,
    confirmLabel = 'Hapus',
    cancelLabel = 'Batal',
    variant = 'danger',
    loading = false,
}: ConfirmDialogProps) {
    return (
        <Modal
            open={open}
            onClose={onClose}
            title={title}
            description={description}
            size="sm"
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={loading}>
                        {cancelLabel}
                    </Button>
                    <Button variant={variant} onClick={onConfirm} loading={loading}>
                        {confirmLabel}
                    </Button>
                </>
            }
        />
    );
}