import React, { useEffect, useState } from "react";
import { Head, Link, router, usePage, useForm } from "@inertiajs/react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import {
    IconClockHour6,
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

const formatCurrency = (value = 0) =>
    new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        minimumFractionDigits: 0,
    }).format(value);

const formatDate = (value) => {
    if (!value) return "-";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    return d.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

export default function PayablesIndex({ payables, filters = {}, suppliers = [] }) {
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

    const statusBadge = (value) => {
        const base = "px-2 py-1 text-xs font-semibold rounded-full";
        switch (value) {
            case "paid":
                return <span className={`${base} bg-success-100 text-success-700`}>Lunas</span>;
            case "partial":
                return <span className={`${base} bg-primary-100 text-primary-700`}>Parsial</span>;
            case "overdue":
                return <span className={`${base} bg-rose-100 text-rose-700`}>Jatuh Tempo</span>;
            default:
                return <span className={`${base} bg-amber-100 text-amber-700`}>Belum Lunas</span>;
        }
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
                <div className="flex items-center justify-between flex-wrap gap-3">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Hutang Supplier</h1>
                        <p className="text-sm text-slate-500">
                            Catat dan lacak pembayaran hutang ke supplier.
                        </p>
                    </div>
                </div>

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

                {/* Table + Cards */}
                <div className="bg-transparent border-0 shadow-none rounded-2xl sm:bg-white sm:dark:bg-slate-900 sm:border sm:border-slate-200 sm:dark:border-slate-800 sm:overflow-hidden">
                    <div className="w-full overflow-x-auto hidden sm:block">
                        <div className="min-w-[720px]">
                            <div className="grid grid-cols-12 px-3 sm:px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-100 dark:border-slate-800">
                                <div className="col-span-2">Dokumen</div>
                                <div className="col-span-2">Supplier</div>
                                <div className="col-span-2 text-right">Total</div>
                                <div className="col-span-2 text-right">Sisa</div>
                                <div className="col-span-2 text-right">Jatuh Tempo</div>
                                <div className="col-span-2 text-center min-w-[140px]">Status</div>
                            </div>
                            {rows.length ? (
                                rows.map((item) => (
                                    <Link
                                        key={item.id}
                                        href={route("payables.show", item.id)}
                                        className="grid grid-cols-12 gap-2 px-3 sm:px-4 py-3 items-center border-b border-slate-100 dark:border-slate-800 hover:bg-primary-50/50 dark:hover:bg-slate-800/50 transition-colors"
                                    >
                                        <div className="col-span-2">
                                            <p className="text-sm font-semibold text-slate-800 dark:text-white">
                                                {item.document_number}
                                            </p>
                                        </div>
                                        <div className="col-span-2">
                                            <p className="text-sm text-slate-700 dark:text-slate-200">
                                                {item.supplier?.name || "-"}
                                            </p>
                                        </div>
                                        <div className="col-span-2 text-right text-sm font-semibold text-slate-900 dark:text-white">
                                            {formatCurrency(item.total)}
                                        </div>
                                        <div className="col-span-2 text-right text-sm font-semibold text-primary-600 dark:text-primary-400">
                                            {formatCurrency(item.remaining)}
                                        </div>
                                        <div className="col-span-2 text-right text-sm text-slate-600 dark:text-slate-400">
                                            {formatDate(item.due_date)}
                                        </div>
                                        <div className="col-span-2 flex justify-center whitespace-nowrap">
                                            {statusBadge(item.status)}
                                        </div>
                                    </Link>
                                ))
                            ) : (
                                <div className="p-8 text-center text-slate-500">
                                    <IconAlertCircle
                                        size={28}
                                        className="mx-auto mb-2 text-slate-400"
                                    />
                                    Belum ada data hutang.
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Mobile Cards */}
                    <div className="sm:hidden flex flex-col gap-3 px-1">
                        {rows.length ? (
                            rows.map((item) => (
                                <Link
                                    key={item.id}
                                    href={route("payables.show", item.id)}
                                    className="p-4 space-y-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm"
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
                                        <div className="text-right space-y-2">
                                            {statusBadge(item.status)}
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
                                            <p className="font-medium">
                                                {item.supplier?.name || "-"}
                                            </p>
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
                            <div className="p-6 text-center text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
                                <IconAlertCircle
                                    size={28}
                                    className="mx-auto mb-2 text-slate-400"
                                />
                                Belum ada data hutang.
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}

PayablesIndex.layout = (page) => <DashboardLayout children={page} />;
