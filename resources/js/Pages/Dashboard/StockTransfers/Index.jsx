
import { Head, Link } from "@inertiajs/react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import { buttonStyles } from "@/Components/UI/Button";
import Table from "@/Components/UI/Table";
import PageHeader from "@/Components/UI/PageHeader";
import Pagination from "@/Components/App/Pagination";
import Badge from "@/Components/UI/Badge";
import { IconEye, IconPlus } from "@tabler/icons-react";
import { useAuthorization } from "@/Utils/authorization";
import { formatDateTime } from "@/Utils/format";
import { statusMeta, stockTransferStatus } from "@/Utils/status";

export default function Index({ transfers }) {
    const { can } = useAuthorization();

    return (
        <>
            <Head title="Transfer Stok" />

            <div className="space-y-6">
                <PageHeader
                    title="Transfer Stok"
                    description="Kelola transfer stok antar gudang / cabang"
                    actions={
                        can("stock-transfers-create") && (
                            <Link
                                href={route("stock-transfers.create")}
                                className={buttonStyles()}
                            >
                                <IconPlus size={18} />
                                Transfer Baru
                            </Link>
                        )
                    }
                />

                <Table.Card title="Daftar Transfer Stok">
                    <Table>
                        <Table.Thead>
                            <Table.Tr>
                                <Table.Th>Dokumen</Table.Th>
                                <Table.Th>Asal</Table.Th>
                                <Table.Th>Tujuan</Table.Th>
                                <Table.Th>Status</Table.Th>
                                <Table.Th>Item</Table.Th>
                                <Table.Th>Dibuat</Table.Th>
                                <Table.Th className="w-24 text-center">Aksi</Table.Th>
                            </Table.Tr>
                        </Table.Thead>
                        <Table.Tbody>
                            {transfers.data.length > 0 ? (
                                transfers.data.map((t) => {
                                    const status = statusMeta(stockTransferStatus, t.status);
                                    return (
                                    <Table.Tr key={t.id} className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                        <Table.Td>
                                            <p className="font-semibold text-slate-800 dark:text-slate-200">{t.document_number}</p>
                                        </Table.Td>
                                        <Table.Td>{t.source_warehouse?.name || "-"}</Table.Td>
                                        <Table.Td>{t.destination_warehouse?.name || "-"}</Table.Td>
                                        <Table.Td><Badge tone={status.tone}>{status.label}</Badge></Table.Td>
                                        <Table.Td>{t.items_count}</Table.Td>
                                        <Table.Td>{formatDateTime(t.created_at, { dateStyle: "medium", timeStyle: "short" })}</Table.Td>
                                        <Table.Td className="text-center">
                                            <Link
                                                href={route("stock-transfers.show", t.id)}
                                                aria-label={`Lihat ${t.document_number}`}
                                                className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-600 transition hover:border-primary-300 hover:text-primary-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                            >
                                                <IconEye size={18} />
                                            </Link>
                                        </Table.Td>
                                    </Table.Tr>
                                    );
                                })
                            ) : (
                                <Table.Empty colSpan={7} message={<div className="text-slate-500 dark:text-slate-400">Belum ada transfer stok.</div>} />
                            )}
                        </Table.Tbody>
                    </Table>
                </Table.Card>

                {transfers.last_page > 1 && <Pagination links={transfers.links} />}
            </div>
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;
