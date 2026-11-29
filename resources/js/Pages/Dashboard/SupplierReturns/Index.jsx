
import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, Link, router } from "@inertiajs/react";
import { buttonStyles } from "@/Components/UI/Button";
import Field from "@/Components/UI/Field";
import SearchInput from "@/Components/UI/SearchInput";
import Select from "@/Components/UI/Select";
import Table from "@/Components/UI/Table";
import Pagination from "@/Components/App/Pagination";
import { useAuthorization } from "@/Utils/authorization";
import {
    IconCirclePlus,
    IconEye,
    IconTruckReturn,
} from "@tabler/icons-react";

const formatDateTime = (value) =>
    value
        ? new Intl.DateTimeFormat("id-ID", {
              dateStyle: "medium",
              timeStyle: "short",
          }).format(new Date(value))
        : "-";

const statusBadge = (status) => {
    const base = "inline-flex rounded-full px-2.5 py-1 text-xs font-semibold";
    const map = {
        draft: "bg-warning-100 text-warning-700 dark:bg-warning-950/30 dark:text-warning-400",
        completed: "bg-success-100 text-success-700 dark:bg-success-950/30 dark:text-success-400",
        cancelled: "bg-rose-100 text-rose-700 dark:bg-rose-950/30 dark:text-rose-400",
    };
    const labels = {
        draft: "Draft",
        completed: "Selesai",
        cancelled: "Dibatalkan",
    };
    return <span className={`${base} ${map[status] || map.draft}`}>{labels[status] || status}</span>;
};

export default function Index({ returns, filters, suppliers }) {
    const { can } = useAuthorization();

    const handleFilterChange = (key, value) => {
        router.get(
            route("supplier-returns.index"),
            { ...filters, [key]: value },
            { preserveState: true, replace: true }
        );
    };

    return (
        <>
            <Head title="Retur Supplier" />
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                        Retur Supplier
                    </h1>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Kelola retur barang ke supplier.
                    </p>
                </div>
                {can("supplier-returns-create") && (
                    <Link
                        href={route("supplier-returns.create")}
                        className={buttonStyles()}
                    >
                        <IconCirclePlus size={18} />
                        Buat Retur
                    </Link>
                )}
            </div>

            <div className="mb-4 grid grid-cols-1 items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 md:grid-cols-4">
                <SearchInput
                    value={filters.search || ""}
                    onChange={(e) => handleFilterChange("search", e.target.value)}
                    label="Cari nomor dokumen"
                    placeholder="Cari nomor dokumen..."
                    className="md:col-span-2"
                    inputClassName="h-11"
                />
                <Field label="Status">
                    <Select
                        value={filters.status || ""}
                        onChange={(e) => handleFilterChange("status", e.target.value)}
                        className="h-11"
                    >
                        <option value="">Semua Status</option>
                        <option value="draft">Draft</option>
                        <option value="completed">Selesai</option>
                        <option value="cancelled">Dibatalkan</option>
                    </Select>
                </Field>
                <Field label="Supplier">
                    <Select
                        value={filters.supplier || ""}
                        onChange={(e) => handleFilterChange("supplier", e.target.value)}
                        className="h-11"
                    >
                        <option value="">Semua Supplier</option>
                        {suppliers.map((s) => (
                            <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                    </Select>
                </Field>
            </div>

            <Table.Card title="Daftar Retur Supplier">
                <Table>
                    <Table.Thead>
                        <tr>
                            <Table.Th>Dokumen</Table.Th>
                            <Table.Th>Supplier</Table.Th>
                            <Table.Th>Status</Table.Th>
                            <Table.Th>Item</Table.Th>
                            <Table.Th>Tanggal</Table.Th>
                            <Table.Th>Dibuat Oleh</Table.Th>
                            <Table.Th className="w-24 text-center">Aksi</Table.Th>
                        </tr>
                    </Table.Thead>
                    <Table.Tbody>
                        {returns.data.length > 0 ? (
                            returns.data.map((ret) => (
                                <tr key={ret.id} className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                    <Table.Td>
                                        <p className="font-semibold text-slate-800 dark:text-slate-200">{ret.document_number}</p>
                                        <p className="text-xs text-slate-500">{ret.created_at?.split("T")[0]}</p>
                                    </Table.Td>
                                    <Table.Td>{ret.supplier?.name || "-"}</Table.Td>
                                    <Table.Td>{statusBadge(ret.status)}</Table.Td>
                                    <Table.Td>{ret.items_count}</Table.Td>
                                    <Table.Td>{formatDateTime(ret.returned_at || ret.created_at)}</Table.Td>
                                    <Table.Td>{ret.creator?.name || "-"}</Table.Td>
                                    <Table.Td className="text-center">
                                        <Link
                                            href={route("supplier-returns.show", ret.id)}
                                            aria-label={`Lihat ${ret.document_number}`}
                                            className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-600 transition hover:border-primary-300 hover:text-primary-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-primary-700 dark:hover:text-primary-400"
                                        >
                                            <IconEye size={18} />
                                        </Link>
                                    </Table.Td>
                                </tr>
                            ))
                        ) : (
                            <Table.Empty colSpan={7} message={
                                <div className="text-slate-500 dark:text-slate-400">
                                    Belum ada data retur supplier.
                                </div>
                            }>
                                <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                                    <IconTruckReturn size={28} className="text-slate-400" />
                                </div>
                            </Table.Empty>
                        )}
                    </Table.Tbody>
                </Table>
            </Table.Card>

            {returns.last_page > 1 && <Pagination links={returns.links} />}
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;
