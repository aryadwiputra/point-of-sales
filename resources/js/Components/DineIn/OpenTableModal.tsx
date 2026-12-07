import { useForm } from "@inertiajs/react";
import Modal from "@/Components/UI/Modal";
import Button from "@/Components/UI/Button";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import { useTranslation } from "react-i18next";

export default function OpenTableModal({ show, table, onClose, onSuccess }) {
    const { t } = useTranslation();
    const { data, setData, post, processing, errors, reset } = useForm({
        guest_count: 2,
        notes: "",
    });

    const submit = (event) => {
        event.preventDefault();
        post(route("dine-sessions.store", table.id), {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                onSuccess?.();
            },
        });
    };

    return (
        <Modal
            open={show}
            onClose={onClose}
            title={table
                ? t("dineIn.openTableTitle", { name: table.name })
                : t("dineIn.openTable")}
            size="md"
        >
            <form onSubmit={submit} className="space-y-4">
                <Field label={t("dineIn.guestCount")} error={errors.guest_count} required>
                    <Input
                        type="number"
                        min="1"
                        value={data.guest_count}
                        onChange={(e) => setData("guest_count", parseInt(e.target.value) || 1)}
                    />
                </Field>
                <Field label={t("common.labels.note")} error={errors.notes}>
                    <Input
                        value={data.notes}
                        onChange={(e) => setData("notes", e.target.value)}
                        placeholder={t("common.labels.optional")}
                    />
                </Field>
                <div className="flex justify-end gap-3 pt-2">
                    <Button variant="secondary" onClick={onClose}>{t("common.buttons.cancel")}</Button>
                    <Button type="submit" loading={processing}>{t("dineIn.openTable")}</Button>
                </div>
            </form>
        </Modal>
    );
}