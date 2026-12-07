import { useEffect, useId, useState } from 'react';
import type { ReactNode } from 'react';
import Button from './Button';
import Field from './Field';
import Input from './Input';
import Modal from './Modal';
import { useTranslation } from "react-i18next";

type PromptDialogProps = {
    open: boolean;
    onClose: () => void;
    onSubmit?: (value: string) => void;
    title?: string;
    description?: ReactNode;
    label?: string;
    placeholder?: string;
    defaultValue?: string;
    confirmLabel?: string;
    cancelLabel?: string;
    required?: boolean;
    loading?: boolean;
    error?: ReactNode;
};

export default function PromptDialog({
    open,
    onClose,
    onSubmit,
    title,
    description,
    label,
    placeholder,
    defaultValue = '',
    confirmLabel,
    cancelLabel,
    required = false,
    loading = false,
    error,
}: PromptDialogProps) {
    const { t } = useTranslation();
    const [value, setValue] = useState(defaultValue);
    const formId = useId();

    useEffect(() => {
        if (open) {
            setValue(defaultValue);
        }
    }, [open, defaultValue]);

    const submit = (event) => {
        event.preventDefault();

        if (required && !value.trim()) {
            return;
        }

        onSubmit?.(value);
    };

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={title ?? t("common.dialogs.promptTitle")}
            description={description}
            size="sm"
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={loading}>
                        {cancelLabel ?? t("common.buttons.cancel")}
                    </Button>
                    <Button type="submit" form={formId} loading={loading}>
                        {confirmLabel ?? t("common.buttons.save")}
                    </Button>
                </>
            }
        >
            <form id={formId} onSubmit={submit}>
                <Field label={label ?? t("common.labels.value")} error={error} required={required}>
                    <Input
                        value={value}
                        onChange={(event) => setValue(event.target.value)}
                        placeholder={placeholder}
                        autoFocus
                    />
                </Field>
            </form>
        </Modal>
    );
}