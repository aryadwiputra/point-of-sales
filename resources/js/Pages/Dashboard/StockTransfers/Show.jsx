
import { useState } from "react";
import { Head, Link, router } from "@inertiajs/react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import Button from "@/Components/UI/Button";
import ConfirmDialog from "@/Components/UI/ConfirmDialog";
import Table from "@/Components/UI/Table";
import { IconArrowLeft, IconArrowsLeftRight, IconSend, IconCheck, IconX } from "@tabler/icons-react";
import { useAuthorization } from "@/Utils/authorization";

const formatDateTime = (value) => {
    if (!value) return "-";
    return new Intl.DateTimeFormat("id-ID", { dateStyle: "full", timeStyle: "short" }).format(new Date(value));
};

const statusBadge = (status) => {
    const styles = {
        draft: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
        in_transit: "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400",
        completed: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400",
        cancelled: "bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400",
    };
    const labels = { draft: "Draft", in_transit: "In Transit", completed: "Selesai", cancelled: "Batal" };
    return <span className={`inline-flex rounded-full px-3 py-1.5 text-sm font-semibold ${styles[status] || styles.draft}`}>{labels[status] || status}</span>;
};

export default function Show({ transfer }) {
    const { can } = useAuthorization();
    const [pendingAction, setPendingAction] = useState(null);

    const confirmAction = (action, label) => {
        setPendingAction({ action, label });
    };

    const submitPendingAction = () => {
        if (!pendingAction) return;
        router.post(route(`stock-transfers.${pendingAction.action}`, transfer.id));
        setPendingAction(null);
    };

    return (
        <>
            <Head title={`Transfer ${transfer.document_number}`} />

            <div className="space-y-6">
                <div className="flex items-start justify-between">
                    <div>
                        <Link href={route("stock-transfers.index")} className="mb-3 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-primary-600">
                            <IconArrowLeft size={16} /> Kembali ke daftar transfer
                        </Link>
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{transfer.document_number}</h1>
                    </div>
                    {statusBadge(transfer.status)}
                </div>

                <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Detail Transfer</h2>
                        <div className="mt-5 grid gap-4 sm:grid-cols-2">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Gudang Asal</p>
                                <p className="mt-1 text-sm text-slate-900 dark:text-white">{transfer.source_warehouse?.name || "-"}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Gudang Tujuan</p>
                                <p className="mt-1 text-sm text-slate-900 dark:text-white">{transfer.destination_warehouse?.name || "-"}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Dibuat Oleh</p>
                                <p className="mt-1 text-sm text-slate-900 dark:text-white">{transfer.creator?.name || "-"}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Dibuat Pada</p>
                                <p className="mt-1 text-sm text-slate-900 dark:text-white">{formatDateTime(transfer.created_at)}</p>
                            </div>
                            {transfer.completed_at && (
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Selesai</p>
                                    <p className="mt-1 text-sm text-slate-900 dark:text-white">{formatDateTime(transfer.completed_at)}</p>
                                </div>
                            )}
                            <div className="sm:col-span-2">
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Catatan</p>
                                <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">{transfer.notes || "-"}</p>
                            </div>
                        </div>

                        <h3 className="mt-6 text-base font-semibold text-slate-900 dark:text-white">Item Transfer</h3>
                        <div className="mt-3">
                            <Table>
                                <Table.Thead>
                                    <tr>
                                        <Table.Th>Produk</Table.Th>
                                        <Table.Th className="text-right">Qty</Table.Th>
                                    </tr>
                                </Table.Thead>
                                <Table.Tbody>
                                    {transfer.items.map((item) => (
                                        <tr key={item.id}>
                                            <Table.Td>
                                                <p className="font-medium text-slate-800 dark:text-slate-200">{item.product?.title || "-"}</p>
                                                <p className="text-xs text-slate-500">{item.product?.sku || "-"}</p>
                                            </Table.Td>
                                            <Table.Td className="text-right font-medium">{item.qty}</Table.Td>
                                        </tr>
                                    ))}
                                </Table.Tbody>
                            </Table>
                        </div>
                    </div>

                    <div className="space-y-4">
                        {transfer.status === "draft" && (
                            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Aksi</h2>
                                <div className="mt-4 space-y-3">
                                    {can("stock-transfers-send") && (
                                        <Button fullWidth onClick={() => confirmAction("send", "mengirim")}>
                                            <IconSend size={18} /> Kirim Barang
                                        </Button>
                                    )}
                                    {can("stock-transfers-cancel") && (
                                        <Button fullWidth variant="secondary" onClick={() => confirmAction("cancel", "membatalkan")}>
                                            <IconX size={18} /> Batalkan
                                        </Button>
                                    )}
                                </div>
                            </div>
                        )}

                        {transfer.status === "in_transit" && (
                            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Aksi</h2>
                                <div className="mt-4 space-y-3">
                                    {can("stock-transfers-receive") && (
                                        <Button fullWidth onClick={() => confirmAction("receive", "menerima")}>
                                            <IconCheck size={18} /> Terima Barang
                                        </Button>
                                    )}
                                    {can("stock-transfers-cancel") && (
                                        <Button fullWidth variant="secondary" onClick={() => confirmAction("cancel", "membatalkan")}>
                                            <IconX size={18} /> Batalkan & Kembalikan
                                        </Button>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <ConfirmDialog
                open={Boolean(pendingAction)}
                onClose={() => setPendingAction(null)}
                onConfirm={submitPendingAction}
                title="Konfirmasi Transfer"
                description={pendingAction ? `Yakin ingin ${pendingAction.label} transfer ini?` : ""}
                confirmLabel="Ya, Lanjutkan"
            />
        </>
    );
}

Show.layout = (page) => <DashboardLayout children={page} />;
