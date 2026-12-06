import { router } from "@inertiajs/react";
import Modal from "@/Components/UI/Modal";
import Button from "@/Components/UI/Button";

export default function MoveTableModal({ show, session, tables, onClose }) {
    const targets = (tables ?? []).filter(
        (table) => table.id !== session?.dine_table_id && table.is_active && !table.occupancy
    );

    const move = (table) => {
        router.post(route("dine-sessions.move", session.id), {
            dine_table_id: table.id,
        }, {
            preserveScroll: true,
            onSuccess: onClose,
        });
    };

    return (
        <Modal open={show} onClose={onClose} title="Pindah Meja" size="md">
            <div className="space-y-2">
                {targets.length === 0 && (
                    <p className="text-sm text-slate-500">Tidak ada meja kosong yang tersedia.</p>
                )}
                {targets.map((table) => (
                    <Button
                        key={table.id}
                        variant="secondary"
                        fullWidth
                        onClick={() => move(table)}
                        className="!h-auto justify-between p-3 text-left"
                    >
                        <span className="text-sm font-medium">{table.name}</span>
                        <span className="text-xs text-slate-500">{table.area?.name ?? "Tanpa area"}</span>
                    </Button>
                ))}
            </div>
        </Modal>
    );
}