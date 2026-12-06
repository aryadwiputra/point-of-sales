import { router } from "@inertiajs/react";
import Modal from "@/Components/UI/Modal";
import Button from "@/Components/UI/Button";

export default function MergeTableModal({ show, session, sessions, onClose }) {
    const targets = (sessions ?? []).filter(
        (candidate) => candidate.id !== session?.id && candidate.bills?.some((b) => b.status === "open")
    );

    const merge = (target) => {
        router.post(route("dine-sessions.merge", session.id), {
            target_session_id: target.id,
        }, {
            preserveScroll: true,
            onSuccess: onClose,
        });
    };

    return (
        <Modal open={show} onClose={onClose} title="Gabung Meja" size="md">
            <div className="space-y-2">
                {targets.length === 0 && (
                    <p className="text-sm text-slate-500">Tidak ada meja terisi lain yang bisa digabung.</p>
                )}
                {targets.map((target) => (
                    <Button
                        key={target.id}
                        variant="secondary"
                        fullWidth
                        onClick={() => merge(target)}
                        className="!h-auto justify-between p-3 text-left"
                    >
                        <span className="text-sm font-medium">{target.table?.name ?? `Sesi ${target.id}`}</span>
                        <span className="text-xs text-slate-500">{target.bills?.length ?? 0} bill</span>
                    </Button>
                ))}
            </div>
        </Modal>
    );
}