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
import { useTranslation } from "react-i18next";

export default function PayablesIndex({
    payables,
    filters = {},
    suppliers = [],
}: {
    payables: Paginated<PayableEntity>;
    filters?: { invoice?: string; status?: string; supplier?: string };
    suppliers?: NamedEntity[];
}) {
    const { t } = useTranslation();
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
            <Head title={t("payables.title")} />
            <div className="space-y-6">
                <PageHeader
                    title={t("payables.title")}
                    description={t("payables.subtitle")}
                />

                {/* Create form */}
                <form
                    onSubmit={submitCreate}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 grid grid-cols-1 md:grid-cols-5 gap-3"
                >
                    <Field label={t("suppliers.singular")}>
                        <Select
                            value={data.supplier_id}
                            onChange={(e) => setData("supplier_id", e.target.value)}
                        >
                            <option value="">{t("common.labels.generalCustomer")}</option>
                            {suppliers.map((s) => (
                                <option key={s.id} value={s.id}>
                                    {s.name}
                                </option>
                            ))}
                        </Select>
                    </Field>
                    <Field label={t("payables.documentNumber")}>
                        <Input
                            value={data.document_number}
                            onChange={(e) => setData("document_number", e.target.value)}
                            placeholder={t("payables.optional")}
                        />
                    </Field>
                    <Field label={t("common.labels.total")} required error={errors.total}>
                        <Input
                            type="number"
                            min="1"
                            value={data.total}
                            onChange={(e) => setData("total", e.target.value)}
                            required
                        />
                    </Field>
                    <Field label={t("payables.dueDate")}>
                        <DateInput
                            
                            value={data.due_date}
                            onChange={(e) => setData("due_date", e.target.value)}
                        />
                    </Field>
                    <div className="flex items-start pt-6">
                        <Button type="submit" loading={processing} fullWidth>
                            <IconPlus size={16} />{t("common.buttons.save")}</Button>
                    </div>
                    <Field label={t("common.labels.note")} className="md:col-span-5">
                        <Textarea
                            rows={2}
                            value={data.note}
                            onChange={(e) => setData("note", e.target.value)}
                            placeholder={t("payables.additionalNotes")}
                        />
                    </Field>
                </form>

                {/* Filters */}
                <form
                    onSubmit={applyFilter}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end"
                >
                    <Field label={t("payables.search")}>
                        <SearchInput
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder={t("payables.searchDocument")}
                        />
                    </Field>
                    <Field label={t("suppliers.singular")}>
                        <Select
                            value={supplierId}
                            onChange={(e) => setSupplierId(e.target.value)}
                        >
                            <option value="">{t("payables.allSuppliers")}</option>
                            {suppliers.map((s) => (
                                <option key={s.id} value={s.id}>
                                    {s.name}
                                </option>
                            ))}
                        </Select>
                    </Field>
                    <Field label={t("common.labels.status")}>
                        <Select
                            value={status}
                            onChange={(e) => setStatus(e.target.value)}
                        >
                            <option value="">{t("common.labels.allStatus")}</option>
                            <option value="unpaid">{t("payables.statusUnpaid")}</option>
                            <option value="partial">{t("payables.statusPartial")}</option>
                            <option value="paid">{t("payables.statusPaid")}</option>
                            <option value="overdue">{t("payables.dueDate")}</option>
                        </Select>
                    </Field>
                    <Button type="submit" fullWidth>{t("payables.apply")}</Button>
                </form>

                <div className="hidden sm:block">
                    <Table.Card title={t("payables.listTitle")}>
                        <Table>
                            <Table.Thead>
                                <Table.Tr>
                                    <Table.Th>{t("payables.document")}</Table.Th>
                                    <Table.Th>{t("suppliers.singular")}</Table.Th>
                                    <Table.Th align="right">{t("common.labels.total")}</Table.Th>
                                    <Table.Th align="right">{t("common.labels.remaining")}</Table.Th>
                                    <Table.Th align="right">{t("payables.dueDate")}</Table.Th>
                                    <Table.Th align="center">{t("common.labels.status")}</Table.Th>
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
                                                <Badge tone={statusMeta(payableStatus, item.status, t).tone}>
                                                    {statusMeta(payableStatus, item.status, t).label}
                                                </Badge>
                                            </Table.Td>
                                        </Table.Tr>
                                    ))
                                ) : (
                                    <Table.Empty colSpan={6} message={t("payables.empty")}>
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
                                        <p className="text-xs text-slate-500 dark:text-slate-400">{t("payables.document")}</p>
                                        <p className="text-base font-semibold text-slate-900 dark:text-white">
                                            {item.document_number || "-"}
                                        </p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            {t("common.labels.dueDateColon")} {formatDate(item.due_date)}
                                        </p>
                                    </div>
                                    <div className="space-y-2 text-right">
                                        <Badge tone={statusMeta(payableStatus, item.status, t).tone}>
                                            {statusMeta(payableStatus, item.status, t).label}
                                        </Badge>
                                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                                            {formatCurrency(item.total)}
                                        </p>
                                        <p className="text-xs text-primary-600 dark:text-primary-400">
                                            {t("payables.remainingAmount", { amount: formatCurrency(item.remaining) })}
                                        </p>
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-2 text-sm text-slate-600 dark:text-slate-300">
                                    <div>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">{t("suppliers.singular")}</p>
                                        <p className="font-medium">{item.supplier?.name || "-"}</p>
                                    </div>
                                    <div className="text-center">
                                        <p className="text-xs text-slate-500 dark:text-slate-400">{t("common.labels.status")}</p>
                                        <p className="font-medium capitalize">{item.status}</p>
                                    </div>
                                </div>
                            </Link>
                        ))
                    ) : (
                        <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                            <IconAlertCircle size={28} className="mx-auto mb-2 text-slate-400" />{t("payables.empty")}</div>
                    )}
                </div>
            </div>
        </>
    );
}

PayablesIndex.layout = (page) => <DashboardLayout children={page} />;
