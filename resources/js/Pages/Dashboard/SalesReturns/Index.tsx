import { useEffect, useState } from "react";
import { Head, Link, router } from "@inertiajs/react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import Pagination from "@/Components/App/Pagination";
import Button from "@/Components/UI/Button";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import DateInput from "@/Components/UI/DateInput";
import PageHeader from "@/Components/UI/PageHeader";
import Table from "@/Components/UI/Table";
import Select from "@/Components/UI/Select";
import Badge from "@/Components/UI/Badge";
import { formatCurrency, formatDate } from "@/Utils/format";
import { salesReturnStatus, salesReturnType } from "@/Utils/status";

export default function Index({ salesReturns, filters }) {
    const [form, setForm] = useState({
        code: filters.code || "",
        invoice: filters.invoice || "",
        date_from: filters.date_from || "",
        date_to: filters.date_to || "",
        return_type: filters.return_type || "",
    });

    useEffect(() => {
        setForm({
            code: filters.code || "",
            invoice: filters.invoice || "",
            date_from: filters.date_from || "",
            date_to: filters.date_to || "",
            return_type: filters.return_type || "",
        });
    }, [filters]);

    const submit = (event) => {
        event.preventDefault();
        router.get(route("sales-returns.index"), form, {
            preserveScroll: true,
            preserveState: true,
        });
    };

    const rows = salesReturns.data || [];

    return (
        <>
            <Head title="Retur Penjualan" />

            <div className="space-y-6">
                <PageHeader
                    title="Retur Penjualan"
                    description="Histori retur penjualan berdasarkan transaksi asal."
                />

                <form
                    onSubmit={submit}
                    className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 md:grid-cols-2 xl:grid-cols-5 dark:border-slate-800 dark:bg-slate-900"
                >
                    <Field label="Kode Retur">
                        <Input
                            type="text"
                            value={form.code}
                            onChange={(event) =>
                                setForm((prev) => ({
                                    ...prev,
                                    code: event.target.value,
                                }))
                            }
                            placeholder="Kode retur"
                            className="h-11"
                        />
                    </Field>
                    <Field label="Invoice">
                        <Input
                            type="text"
                            value={form.invoice}
                            onChange={(event) =>
                                setForm((prev) => ({
                                    ...prev,
                                    invoice: event.target.value,
                                }))
                            }
                            placeholder="Invoice transaksi"
                            className="h-11"
                        />
                    </Field>
                    <Field label="Dari Tanggal">
                        <DateInput
                            value={form.date_from}
                            onChange={(event) =>
                                setForm((prev) => ({
                                    ...prev,
                                    date_from: event.target.value,
                                }))
                            }
                            className="h-11"
                        />
                    </Field>
                    <Field label="Sampai Tanggal">
                        <DateInput
                            value={form.date_to}
                            onChange={(event) =>
                                setForm((prev) => ({
                                    ...prev,
                                    date_to: event.target.value,
                                }))
                            }
                            className="h-11"
                        />
                    </Field>
                    <Field label="Metode Retur">
                        <div className="flex gap-2">
                            <Select
                                value={form.return_type}
                                onChange={(event) =>
                                    setForm((prev) => ({
                                        ...prev,
                                        return_type: event.target.value,
                                    }))
                                }
                                className="h-11 flex-1"
                            >
                                <option value="">Semua metode</option>
                                <option value="refund_cash">Refund Tunai</option>
                                <option value="store_credit">Saldo Toko</option>
                            </Select>
                            <Button type="submit">Filter</Button>
                        </div>
                    </Field>
                </form>

                <Table.Card title="Daftar Retur">
                    <Table>
                        <Table.Thead>
                        <Table.Tr>
                            <Table.Th>Kode</Table.Th>
                            <Table.Th>Invoice</Table.Th>
                            <Table.Th>Tanggal</Table.Th>
                            <Table.Th>Pelanggan</Table.Th>
                            <Table.Th>Metode</Table.Th>
                            <Table.Th className="text-right">Nominal</Table.Th>
                            <Table.Th className="text-center">Status</Table.Th>
                            <Table.Th className="text-center">Aksi</Table.Th>
                        </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                        {rows.length > 0 ? (
                            rows.map((item) => (
                                <Table.Tr key={item.id}>
                                    <Table.Td className="font-medium text-slate-900 dark:text-white">
                                        {item.code}
                                    </Table.Td>
                                    <Table.Td>
                                        {item.transaction?.invoice || "-"}
                                    </Table.Td>
                                    <Table.Td>
                                        {formatDate(item.created_at, {
                                            dateStyle: "medium",
                                        })}
                                    </Table.Td>
                                    <Table.Td>
                                        {item.customer?.name || "Umum"}
                                    </Table.Td>
                                    <Table.Td>
                                        <Badge tone={salesReturnType[item.return_type]?.tone}>
                                            {salesReturnType[item.return_type]?.label ?? item.return_type}
                                        </Badge>
                                    </Table.Td>
                                    <Table.Td className="text-right font-medium text-slate-900 dark:text-white">
                                        {formatCurrency(
                                            item.total_return_amount
                                        )}
                                    </Table.Td>
                                    <Table.Td className="text-center">
                                        <Badge tone={salesReturnStatus[item.status]?.tone}>
                                            {salesReturnStatus[item.status]?.label ?? item.status}
                                        </Badge>
                                    </Table.Td>
                                    <Table.Td className="text-center">
                                        <Link
                                            href={route(
                                                "sales-returns.show",
                                                item.id
                                            )}
                                            className="inline-flex rounded-lg bg-primary-50 px-3 py-2 text-xs font-semibold text-primary-700 hover:bg-primary-100 dark:bg-primary-950/40 dark:text-primary-300"
                                        >
                                            Lihat
                                        </Link>
                                    </Table.Td>
                                </Table.Tr>
                            ))
                        ) : (
                            <Table.Empty
                                colSpan={8}
                                message="Belum ada retur penjualan."
                            />
                        )}
                    </Table.Tbody>
                    </Table>
                </Table.Card>

                {salesReturns.links?.length > 3 && (
                    <Pagination links={salesReturns.links} />
                )}
            </div>
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;
