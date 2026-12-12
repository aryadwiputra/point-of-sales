import type { ReactNode } from 'react';
import DialogShell from './Dialog';
import Button from './Button';
import { useTranslation } from 'react-i18next';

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
    title,
    description,
    confirmLabel,
    cancelLabel,
    variant = 'danger',
    loading = false,
}: ConfirmDialogProps) {
    const { t } = useTranslation();

    return (
        <DialogShell
            open={open}
            onClose={onClose}
            title={title ?? t('common.dialogs.confirmTitle')}
            description={description}
            size="sm"
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={loading}>
                        {cancelLabel ?? t('common.buttons.cancel')}
                    </Button>
                    <Button variant={variant} onClick={onConfirm} loading={loading}>
                        {confirmLabel ?? t('common.buttons.delete')}
                    </Button>
                </>
            }
        />
    );
}