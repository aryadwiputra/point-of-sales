import { useForm } from "@inertiajs/react";
import Modal from "@/Components/UI/Modal";
import Button from "@/Components/UI/Button";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";

export default function OpenTableModal({ show, table, onClose, onSuccess }) {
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
            title={table ? `Buka Meja ${table.name}` : "Buka Meja"}
            size="md"
        >
            <form onSubmit={submit} className="space-y-4">
                <Field label="Jumlah Tamu" error={errors.guest_count} required>
                    <Input
                        type="number"
                        min="1"
                        value={data.guest_count}
                        onChange={(e) => setData("guest_count", parseInt(e.target.value) || 1)}
                    />
                </Field>
                <Field label="Catatan" error={errors.notes}>
                    <Input
                        value={data.notes}
                        onChange={(e) => setData("notes", e.target.value)}
                        placeholder="Opsional"
                    />
                </Field>
                <div className="flex justify-end gap-3 pt-2">
                    <Button variant="secondary" onClick={onClose}>
                        Batal
                    </Button>
                    <Button type="submit" loading={processing}>
                        Buka Meja
                    </Button>
                </div>
            </form>
        </Modal>
    );
}