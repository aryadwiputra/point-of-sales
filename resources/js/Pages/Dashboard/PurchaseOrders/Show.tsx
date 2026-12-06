import { useState } from "react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, Link, router } from "@inertiajs/react";
import Button, { buttonStyles } from "@/Components/UI/Button";
import ConfirmDialog from "@/Components/UI/ConfirmDialog";
import Table from "@/Components/UI/Table";
import PageHeader from "@/Components/UI/PageHeader";
import Badge from "@/Components/UI/Badge";
import { useAuthorization } from "@/Utils/authorization";
import { formatCurrency, formatDateTime } from "@/Utils/format";
import { purchaseOrderStatus, statusMeta } from "@/Utils/status";
import {
    IconArrowLeft,
    IconCheck,
    IconCircleX,
    IconPackage,
    IconTruckDelivery,
} from "@tabler/icons-react";
import toast from "react-hot-toast";

export default function Show({ order }) {
    const { can } = useAuthorization();
    const [confirmingCancel, setConfirmingCancel] = useState(false);
    const canEdit = can("purchase-orders-update");
    const canCreateReceiving = can("goods-receivings-create");
    const orderStatus = statusMeta(purchaseOrderStatus, order.status);

    const placeOrder = () => {
        router.post(route("purchase-orders.place", order.id), {}, {
            preserveScroll: true,
            onSuccess: () => toast.success("PO berhasil dipesan"),
            onError: () => toast.error("Gagal memesan PO"),
        });
    };

    const cancelOrder = () => {
        router.post(route("purchase-orders.cancel", order.id), {}, {
            preserveScroll: true,
            onSuccess: () => toast.success("PO dibatalkan"),
            onError: () => toast.error("Gagal membatalkan PO"),
        });
    };

    const canPlace = order.status === "draft" && canEdit;
    const canCancel = ["draft", "ordered", "partial_received"].includes(order.status) && canEdit;

    return (
        <>
            <Head title={order.document_number} />
            <div className="mb-6">
                <Link
                    href={route("purchase-orders.index")}
                    className="mb-3 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-primary-600"
                >
                    <IconArrowLeft size={16} />
                    Kembali ke daftar PO
                </Link>
                <PageHeader
                    title={
                        <span className="inline-flex items-center gap-2">
                            {order.document_number}
                            <Badge tone={orderStatus.tone}>{orderStatus.label}</Badge>
                        </span>
                    }
                    description={
                        <>
                            Supplier: {order.supplier?.name || "-"} &bull; Dibuat oleh {order.creator?.name || "-"} &bull; {formatDateTime(order.created_at, { dateStyle: "medium", timeStyle: "short" })}
                        </>
                    }
                    actions={
                        <>
                            {canPlace && (
                                <Button
                                    type="button"
                                    onClick={placeOrder}
                                >
                                    <IconCheck size={18} />
                                    Pesan ke Supplier
                                </Button>
                            )}
                            {canCancel && (
                                <Button
                                    type="button"
                                    variant="danger"
                                    onClick={() => setConfirmingCancel(true)}
                                >
                                    <IconCircleX size={18} />
                                    Batalkan PO
                                </Button>
                            )}
                            {canCreateReceiving && ["ordered", "partial_received"].includes(order.status) && (
                                <Link
                                    href={route("goods-receivings.create", { purchase_order_id: order.id })}
                                    className={buttonStyles()}
                                >
                                    <IconTruckDelivery size={18} />
                                    Terima Barang
                                </Link>
                            )}
                        </>
                    }
                >
                    {order.ordered_at && (
                        <p className="text-sm text-slate-500">Dipesan: {formatDateTime(order.ordered_at, { dateStyle: "medium", timeStyle: "short" })}</p>
                    )}
                </PageHeader>
            </div>

            <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
                <div className="space-y-6">
                    <Table.Card title="Item Purchase Order">
                        <Table>
                            <Table.Thead>
                                <Table.Tr>
                                    <Table.Th>Produk</Table.Th>
                                    <Table.Th>Qty Dipesan</Table.Th>
                                    <Table.Th>Qty Diterima</Table.Th>
                                    <Table.Th>Sisa</Table.Th>
                                    <Table.Th>Harga Satuan</Table.Th>
                                    <Table.Th>Subtotal</Table.Th>
                                </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {order.items.length > 0 ? (
                                    order.items.map((item) => {
                                        const remaining = item.qty_ordered - item.qty_received;
                                        return (
                                            <Table.Tr key={item.id}>
                                                <Table.Td>
                                                    <p className="font-medium text-slate-800 dark:text-slate-200">
                                                        {item.product?.title || "Produk #" + item.product_id}
                                                    </p>
                                                    <p className="text-xs text-slate-500">{item.product?.sku || "-"}</p>
                                                </Table.Td>
                                                <Table.Td>{item.qty_ordered}</Table.Td>
                                                <Table.Td>{item.qty_received}</Table.Td>
                                                <Table.Td>
                                                    <span className={`font-semibold ${remaining > 0 ? "text-warning-600" : "text-success-600"}`}>
                                                        {remaining}
                                                    </span>
                                                </Table.Td>
                                                <Table.Td>{formatCurrency(item.unit_price)}</Table.Td>
                                                <Table.Td className="font-semibold">{formatCurrency(item.qty_ordered * item.unit_price)}</Table.Td>
                                            </Table.Tr>
                                        );
                                    })
                                ) : (
                                    <Table.Empty colSpan={6} message={
                                        <div className="text-slate-500 dark:text-slate-400">Tidak ada item pada PO ini.</div>
                                    }>
                                        <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                                            <IconPackage size={28} className="text-slate-400" />
                                        </div>
                                    </Table.Empty>
                                )}
                            </Table.Tbody>
                        </Table>
                    </Table.Card>

                    {order.goods_receivings?.length > 0 && (
                        <Table.Card title="Riwayat Penerimaan Barang">
                            <Table>
                                <Table.Thead>
                                    <Table.Tr>
                                        <Table.Th>Dokumen</Table.Th>
                                        <Table.Th>Tanggal Terima</Table.Th>
                                        <Table.Th>Item</Table.Th>
                                        <Table.Th>Aksi</Table.Th>
                                    </Table.Tr>
                                </Table.Thead>
                                <Table.Tbody>
                                    {order.goods_receivings.map((gr) => (
                                        <Table.Tr key={gr.id}>
                                            <Table.Td className="font-medium">{gr.document_number}</Table.Td>
                                            <Table.Td>{formatDateTime(gr.received_at, { dateStyle: "medium", timeStyle: "short" })}</Table.Td>
                                            <Table.Td>{gr.items?.length || 0}</Table.Td>
                                            <Table.Td>
                                                <Link
                                                    href={route("goods-receivings.show", gr.id)}
                                                    className="text-sm font-medium text-primary-600 hover:text-primary-700 dark:text-primary-400"
                                                >
                                                    Detail
                                                </Link>
                                            </Table.Td>
                                        </Table.Tr>
                                    ))}
                                </Table.Tbody>
                            </Table>
                        </Table.Card>
                    )}
                </div>

                <div className="space-y-6">
                    {order.notes && (
                        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                            <h2 className="mb-3 text-lg font-semibold text-slate-900 dark:text-white">Catatan</h2>
                            <p className="text-sm text-slate-600 dark:text-slate-400">{order.notes}</p>
                        </div>
                    )}

                    {order.payable && (
                        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                            <h2 className="mb-3 text-lg font-semibold text-slate-900 dark:text-white">Hutang Supplier</h2>
                            <div className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-slate-500">Dokumen</span>
                                    <span className="font-medium text-slate-800 dark:text-slate-200">{order.payable.document_number}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-500">Total</span>
                                    <span className="font-medium text-slate-800 dark:text-slate-200">{formatCurrency(order.payable.total)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-500">Dibayar</span>
                                    <span className="font-medium text-slate-800 dark:text-slate-200">{formatCurrency(order.payable.paid)}</span>
                                </div>
                                <Link
                                    href={route("payables.show", order.payable.id)}
                                    className="mt-3 inline-flex text-sm font-medium text-primary-600 hover:text-primary-700 dark:text-primary-400"
                                >
                                    Lihat Detail Hutang &rarr;
                                </Link>
                            </div>
                        </div>
                    )}

                    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">Informasi</h2>
                        <div className="space-y-3 text-sm text-slate-500 dark:text-slate-400">
                            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800">
                                <p className="font-medium text-slate-700 dark:text-slate-200">Alur PO</p>
                                <ul className="mt-2 space-y-2">
                                    <li>1. Buat PO dengan status Draft.</li>
                                    <li>2. Pesan ke supplier untuk mengubah status menjadi Ordered.</li>
                                    <li>3. Terima barang melalui menu Terima Barang.</li>
                                    <li>4. Hutang supplier akan otomatis tercatat.</li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <ConfirmDialog
                open={confirmingCancel}
                onClose={() => setConfirmingCancel(false)}
                onConfirm={() => {
                    setConfirmingCancel(false);
                    cancelOrder();
                }}
                title="Batalkan Purchase Order"
                description={`Batalkan PO ${order.document_number}?`}
                confirmLabel="Batalkan PO"
            />
        </>
    );
}

Show.layout = (page) => <DashboardLayout children={page} />;
