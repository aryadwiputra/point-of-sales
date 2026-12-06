import { useState } from "react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, Link, router } from "@inertiajs/react";
import type { CustomerVoucherEntity, Paginated } from "@/Types";
import { IconButton, buttonStyles } from "@/Components/UI/Button";
import ConfirmDialog from "@/Components/UI/ConfirmDialog";
import Field from "@/Components/UI/Field";
import SearchInput from "@/Components/UI/SearchInput";
import PageHeader from "@/Components/UI/PageHeader";
import Table from "@/Components/UI/Table";
import Pagination from "@/Components/App/Pagination";
import Select from "@/Components/UI/Select";
import {
    IconCirclePlus,
    IconCreditCard,
    IconDatabaseOff,
    IconPencilCog,
    IconTrash,
} from "@tabler/icons-react";
import { useAuthorization } from "@/Utils/authorization";
import toast from "react-hot-toast";
import Badge from "@/Components/UI/Badge";
import { formatCurrency } from "@/Utils/format";
import { voucherStatus } from "@/Utils/status";

export default function Index({
    vouchers,
    filters = {},
}: {
    vouchers: Paginated<CustomerVoucherEntity>;
    filters?: { search?: string; status?: string };
}) {
    const { can } = useAuthorization();
    const [confirming, setConfirming] = useState(null);
    const hasData = vouchers.data.length > 0;

    const handleFilterChange = (key, value) => {
        router.get(
            route("customer-vouchers.index"),
            { ...filters, [key]: value },
            { preserveState: true, replace: true }
        );
    };

    const handleDelete = () => {
        router.delete(route("customer-vouchers.destroy", confirming.id));
        toast.success("Data berhasil dihapus!");
        setConfirming(null);
    };

    return (
        <>
            <Head title="Voucher Customer" />

            <div className="w-full">
                <PageHeader
                    className="mb-6"
                    title="Voucher Customer"
                    description="Voucher personal untuk promosi retensi dan reward pelanggan."
                    actions={
                        can("customer-vouchers-create") && (
                            <Link
                                href={route("customer-vouchers.create")}
                                className={buttonStyles({
                                    className: "shadow-lg shadow-primary-500/30",
                                })}
                            >
                                <IconCirclePlus size={18} />
                                Buat Voucher
                            </Link>
                        )
                    }
                />

                <div className="mb-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex flex-col gap-3 md:flex-row md:items-end">
                        <div className="w-full md:max-w-md">
                            <SearchInput
                                value={filters.search || ""}
                                onChange={(event) =>
                                    handleFilterChange("search", event.target.value)
                                }
                                label="Cari voucher"
                                placeholder="Cari kode, voucher, pelanggan..."
                                inputClassName="h-11"
                            />
                        </div>
                        <Field label="Status" className="w-full md:w-48">
                            <Select
                                value={filters.status || ""}
                                onChange={(event) =>
                                    handleFilterChange("status", event.target.value)
                                }
                                className="h-11"
                            >
                                <option value="">Semua Status</option>
                                <option value="active">Aktif</option>
                                <option value="scheduled">Terjadwal</option>
                                <option value="expired">Expired</option>
                                <option value="used">Sudah Dipakai</option>
                                <option value="inactive">Nonaktif</option>
                            </Select>
                        </Field>
                    </div>
                </div>

                <Table.Card title="Daftar Voucher">
                    <Table>
                        <Table.Thead>
                            <Table.Tr>
                                <Table.Th>Kode</Table.Th>
                                <Table.Th>Pelanggan</Table.Th>
                                <Table.Th>Benefit</Table.Th>
                                <Table.Th>Status</Table.Th>
                                <Table.Th>Kedaluwarsa</Table.Th>
                                <Table.Th className="w-28 text-center">Aksi</Table.Th>
                            </Table.Tr>
                        </Table.Thead>
                        <Table.Tbody>
                            {hasData ? (
                                vouchers.data.map((voucher) => (
                                    <Table.Tr
                                        key={voucher.id}
                                        className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                                    >
                                        <Table.Td>
                                            <div className="flex items-center gap-2">
                                                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-100 text-primary-600 dark:bg-primary-950/40 dark:text-primary-300">
                                                    <IconCreditCard size={18} />
                                                </div>
                                                <div>
                                                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                                        {voucher.code}
                                                    </p>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        {voucher.name}
                                                    </p>
                                                </div>
                                            </div>
                                        </Table.Td>
                                        <Table.Td>
                                            <div>
                                                <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                                                    {voucher.customer?.name}
                                                </p>
                                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                                    {voucher.customer?.no_telp || "-"}
                                                </p>
                                            </div>
                                        </Table.Td>
                                        <Table.Td>
                                            <p className="text-sm text-slate-700 dark:text-slate-300">
                                                {voucher.discount_type === "percentage"
                                                    ? `${voucher.discount_value}%`
                                                    : formatCurrency(voucher.discount_value)}
                                            </p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                Min. {formatCurrency(voucher.minimum_order)}
                                            </p>
                                        </Table.Td>
                                        <Table.Td>
                                            <Badge tone={voucherStatus(voucher).tone}>
                                                {voucherStatus(voucher).label}
                                            </Badge>
                                        </Table.Td>
                                        <Table.Td>
                                            <span className="text-sm text-slate-600 dark:text-slate-400">
                                                {voucher.expires_at
                                                    ? new Date(voucher.expires_at).toLocaleString("id-ID")
                                                    : "-"}
                                            </span>
                                        </Table.Td>
                                        <Table.Td className="text-center">
                                            <div className="flex items-center justify-center gap-2">
                                                {can("customer-vouchers-update") && (
                                                    <Link
                                                        href={route("customer-vouchers.edit", voucher.id)}
                                                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-warning-200 bg-warning-50 text-warning-600 hover:bg-warning-100 dark:border-warning-800 dark:bg-warning-950/30 dark:text-warning-300"
                                                    >
                                                        <IconPencilCog size={16} />
                                                    </Link>
                                                )}
                                                {can("customer-vouchers-delete") && (
                                                    <IconButton
                                                        label={`Hapus voucher ${voucher.code}`}
                                                        variant="secondary"
                                                        onClick={() =>
                                                            setConfirming(voucher)
                                                        }
                                                        className="border-danger-200 bg-danger-50 text-danger-600 hover:bg-danger-100 dark:border-danger-800 dark:bg-danger-950/30 dark:text-danger-300"
                                                    >
                                                        <IconTrash size={16} />
                                                    </IconButton>
                                                )}
                                            </div>
                                        </Table.Td>
                                    </Table.Tr>
                                ))
                            ) : (
                                <Table.Empty colSpan={6} message="Belum ada voucher customer.">
                                    <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                                        <IconDatabaseOff
                                            size={28}
                                            className="text-slate-400"
                                        />
                                    </div>
                                </Table.Empty>
                            )}
                        </Table.Tbody>
                    </Table>
                </Table.Card>

                {vouchers.last_page > 1 && <Pagination links={vouchers.links} />}
            </div>

            <ConfirmDialog
                open={Boolean(confirming)}
                onClose={() => setConfirming(null)}
                onConfirm={handleDelete}
                title="Hapus Voucher Customer"
                description={`Hapus voucher "${confirming?.code}"?`}
            />
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;
