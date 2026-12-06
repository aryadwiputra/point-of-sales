import { useEffect, useState } from "react";
import { Head, Link, router, usePage, useForm } from "@inertiajs/react";
import type { PayableEntity, NamedEntity, Paginated } from "@/Types";
import DashboardLayout from "@/Layouts/DashboardLayout";
import {
    IconAlertCircle,
    IconPlus,
} from "@tabler/icons-react";
import toast from "react-hot-toast";
import Button from "@/Components/UI/Button";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import DateInput from "@/Components/UI/DateInput";
import SearchInput from "@/Components/UI/SearchInput";
import Select from "@/Components/UI/Select";
import Textarea from "@/Components/UI/Textarea";
import PageHeader from "@/Components/UI/PageHeader";
import Table from "@/Components/UI/Table";
import Badge from "@/Components/UI/Badge";
import { formatCurrency, formatDate } from "@/Utils/format";
import { payableStatus, statusMeta } from "@/Utils/status";

export default function PayablesIndex({
    payables,
    filters = {},
    suppliers = [],
}: {
    payables: Paginated<PayableEntity>;
    filters?: { invoice?: string; status?: string; supplier?: string };
    suppliers?: NamedEntity[];
}) {
    const { flash } = usePage().props;
    const [search, setSearch] = useState(filters.invoice || "");
    const [status, setStatus] = useState(filters.status || "");
    const [supplierId, setSupplierId] = useState(filters.supplier || "");
    const { data, setData, post, processing, reset, errors } = useForm({
        supplier_id: "",
        document_number: "",
        total: "",
        due_date: "",
        note: "",
    });

    useEffect(() => {
        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash]);

    const applyFilter = (e) => {
        e.preventDefault();
        router.get(
            route("payables.index"),
            { invoice: search, status, supplier: supplierId },
            { preserveScroll: true, preserveState: true }
        );
    };

    const submitCreate = (e) => {
        e.preventDefault();
        post(route("payables.store"), {
            onSuccess: () => reset(),
        });
    };

    const rows = payables?.data || [];

    return (
        <>
            <Head title="Hutang Supplier" />
            <div className="space-y-6">
                <PageHeader
                    title="Hutang Supplier"
                    description="Catat dan lacak pembayaran hutang ke supplier."
                />

                {/* Create form */}
                <form
                    onSubmit={submitCreate}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 grid grid-cols-1 md:grid-cols-5 gap-3"
                >
                    <Field label="Supplier">
                        <Select
                            value={data.supplier_id}
                            onChange={(e) => setData("supplier_id", e.target.value)}
                        >
                            <option value="">Umum</option>
                            {suppliers.map((s) => (
                                <option key={s.id} value={s.id}>
                                    {s.name}
                                </option>
                            ))}
                        </Select>
                    </Field>
                    <Field label="Nomor Dokumen">
                        <Input
                            value={data.document_number}
                            onChange={(e) => setData("document_number", e.target.value)}
                            placeholder="Opsional"
                        />
                    </Field>
                    <Field label="Total" required error={errors.total}>
                        <Input
                            type="number"
                            min="1"
                            value={data.total}
                            onChange={(e) => setData("total", e.target.value)}
                            required
                        />
                    </Field>
                    <Field label="Jatuh Tempo">
                        <DateInput
                            
                            value={data.due_date}
                            onChange={(e) => setData("due_date", e.target.value)}
                        />
                    </Field>
                    <div className="flex items-start pt-6">
                        <Button type="submit" loading={processing} fullWidth>
                            <IconPlus size={16} />
                            Simpan
                        </Button>
                    </div>
                    <Field label="Catatan" className="md:col-span-5">
                        <Textarea
                            rows={2}
                            value={data.note}
                            onChange={(e) => setData("note", e.target.value)}
                            placeholder="Catatan tambahan (opsional)"
                        />
                    </Field>
                </form>

                {/* Filters */}
                <form
                    onSubmit={applyFilter}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end"
                >
                    <Field label="Pencarian">
                        <SearchInput
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari nomor dokumen"
                        />
                    </Field>
                    <Field label="Supplier">
                        <Select
                            value={supplierId}
                            onChange={(e) => setSupplierId(e.target.value)}
                        >
                            <option value="">Semua Supplier</option>
                            {suppliers.map((s) => (
                                <option key={s.id} value={s.id}>
                                    {s.name}
                                </option>
                            ))}
                        </Select>
                    </Field>
                    <Field label="Status">
                        <Select
                            value={status}
                            onChange={(e) => setStatus(e.target.value)}
                        >
                            <option value="">Semua Status</option>
                            <option value="unpaid">Belum Lunas</option>
                            <option value="partial">Parsial</option>
                            <option value="paid">Lunas</option>
                            <option value="overdue">Jatuh Tempo</option>
                        </Select>
                    </Field>
                    <Button type="submit" fullWidth>
                        Terapkan
                    </Button>
                </form>

                <div className="hidden sm:block">
                    <Table.Card title="Daftar Hutang">
                        <Table>
                            <Table.Thead>
                                <Table.Tr>
                                    <Table.Th>Dokumen</Table.Th>
                                    <Table.Th>Supplier</Table.Th>
                                    <Table.Th align="right">Total</Table.Th>
                                    <Table.Th align="right">Sisa</Table.Th>
                                    <Table.Th align="right">Jatuh Tempo</Table.Th>
                                    <Table.Th align="center">Status</Table.Th>
                                </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {rows.length ? (
                                    rows.map((item) => (
                                        <Table.Tr key={item.id}>
                                            <Table.Td>
                                                <Link
                                                    href={route("payables.show", item.id)}
                                                    className="font-semibold text-slate-900 hover:text-primary-600 dark:text-white dark:hover:text-primary-400"
                                                >
                                                    {item.document_number || "-"}
                                                </Link>
                                            </Table.Td>
                                            <Table.Td>{item.supplier?.name || "-"}</Table.Td>
                                            <Table.Td align="right">{formatCurrency(item.total)}</Table.Td>
                                            <Table.Td align="right">
                                                <span className="font-semibold text-primary-600 dark:text-primary-400">
                                                    {formatCurrency(item.remaining)}
                                                </span>
                                            </Table.Td>
                                            <Table.Td align="right">{formatDate(item.due_date)}</Table.Td>
                                            <Table.Td align="center">
                                                <Badge tone={statusMeta(payableStatus, item.status).tone}>
                                                    {statusMeta(payableStatus, item.status).label}
                                                </Badge>
                                            </Table.Td>
                                        </Table.Tr>
                                    ))
                                ) : (
                                    <Table.Empty colSpan={6} message="Belum ada data hutang.">
                                        <IconAlertCircle size={32} className="mx-auto text-slate-400" />
                                    </Table.Empty>
                                )}
                            </Table.Tbody>
                        </Table>
                    </Table.Card>
                </div>

                <div className="flex flex-col gap-3 sm:hidden">
                    {rows.length ? (
                        rows.map((item) => (
                            <Link
                                key={item.id}
                                href={route("payables.show", item.id)}
                                className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                            >
                                <div className="flex items-start justify-between">
                                    <div className="space-y-1">
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            Dokumen
                                        </p>
                                        <p className="text-base font-semibold text-slate-900 dark:text-white">
                                            {item.document_number || "-"}
                                        </p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            Jatuh tempo: {formatDate(item.due_date)}
                                        </p>
                                    </div>
                                    <div className="space-y-2 text-right">
                                        <Badge tone={statusMeta(payableStatus, item.status).tone}>
                                            {statusMeta(payableStatus, item.status).label}
                                        </Badge>
                                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                                            {formatCurrency(item.total)}
                                        </p>
                                        <p className="text-xs text-primary-600 dark:text-primary-400">
                                            Sisa {formatCurrency(item.remaining)}
                                        </p>
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-2 text-sm text-slate-600 dark:text-slate-300">
                                    <div>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            Supplier
                                        </p>
                                        <p className="font-medium">{item.supplier?.name || "-"}</p>
                                    </div>
                                    <div className="text-center">
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            Status
                                        </p>
                                        <p className="font-medium capitalize">{item.status}</p>
                                    </div>
                                </div>
                            </Link>
                        ))
                    ) : (
                        <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                            <IconAlertCircle size={28} className="mx-auto mb-2 text-slate-400" />
                            Belum ada data hutang.
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}

PayablesIndex.layout = (page) => <DashboardLayout children={page} />;
