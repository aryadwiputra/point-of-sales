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
import { salesReturnStatus, salesReturnType, statusMeta } from "@/Utils/status";
import { useTranslation } from "react-i18next";

export default function Index({ salesReturns, filters }) {
    const { t } = useTranslation();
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
            <Head title={t("salesReturns.pageTitle")} />

            <div className="space-y-6">
                <PageHeader
                    title={t("salesReturns.pageTitle")}
                    description={t("salesReturns.subtitle")}
                />

                <form
                    onSubmit={submit}
                    className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 md:grid-cols-2 xl:grid-cols-5 dark:border-slate-800 dark:bg-slate-900"
                >
                    <Field label={t("salesReturns.returnCode")}>
                        <Input
                            type="text"
                            value={form.code}
                            onChange={(event) =>
                                setForm((prev) => ({
                                    ...prev,
                                    code: event.target.value,
                                }))
                            }
                            placeholder={t("salesReturns.returnCodePlaceholder")}
                            className="h-11"
                        />
                    </Field>
                    <Field label={t("common.labels.invoice")}>
                        <Input
                            type="text"
                            value={form.invoice}
                            onChange={(event) =>
                                setForm((prev) => ({
                                    ...prev,
                                    invoice: event.target.value,
                                }))
                            }
                            placeholder={t("salesReturns.invoicePlaceholder")}
                            className="h-11"
                        />
                    </Field>
                    <Field label={t("salesReturns.fromDate")}>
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
                    <Field label={t("salesReturns.toDate")}>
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
                    <Field label={t("salesReturns.returnMethod")}>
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
                                <option value="">{t("salesReturns.allMethods")}</option>
                                <option value="refund_cash">{t("salesReturns.cashRefund")}</option>
                                <option value="store_credit">{t("salesReturns.storeCredit")}</option>
                            </Select>
                            <Button type="submit">{t("salesReturns.filter")}</Button>
                        </div>
                    </Field>
                </form>

                <Table.Card title={t("salesReturns.listTitle")} className="hidden sm:block">
                    <Table>
                        <Table.Thead>
                        <Table.Tr>
                            <Table.Th>{t("salesReturns.code")}</Table.Th>
                            <Table.Th>{t("common.labels.invoice")}</Table.Th>
                            <Table.Th>{t("common.labels.date")}</Table.Th>
                            <Table.Th>{t("customers.title")}</Table.Th>
                            <Table.Th>{t("salesReturns.method")}</Table.Th>
                            <Table.Th className="text-right">{t("salesReturns.amount")}</Table.Th>
                            <Table.Th className="text-center">{t("common.labels.status")}</Table.Th>
                            <Table.Th className="text-center">{t("common.labels.action")}</Table.Th>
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
                                        {item.customer?.name || t("common.labels.generalCustomer")}
                                    </Table.Td>
                                    <Table.Td>
                                        <Badge tone={statusMeta(salesReturnType, item.return_type, t).tone}>
                                            {statusMeta(salesReturnType, item.return_type, t).label}
                                        </Badge>
                                    </Table.Td>
                                    <Table.Td className="text-right font-medium text-slate-900 dark:text-white">
                                        {formatCurrency(
                                            item.total_return_amount
                                        )}
                                    </Table.Td>
                                    <Table.Td className="text-center">
                                        <Badge tone={statusMeta(salesReturnStatus, item.status, t).tone}>
                                            {statusMeta(salesReturnStatus, item.status, t).label}
                                        </Badge>
                                    </Table.Td>
                                    <Table.Td className="text-center">
                                        <Link
                                            href={route(
                                                "sales-returns.show",
                                                item.id
                                            )}
                                            className="inline-flex rounded-lg bg-primary-50 px-3 py-2 text-xs font-semibold text-primary-700 hover:bg-primary-100 dark:bg-primary-950/40 dark:text-primary-300"
                                        >{t("salesReturns.view")}</Link>
                                    </Table.Td>
                                </Table.Tr>
                            ))
                        ) : (
                            <Table.Empty
                                colSpan={8}
                                message={t("salesReturns.empty")}
                            />
                        )}
                    </Table.Tbody>
                    </Table>
                </Table.Card>

                <div className="flex flex-col gap-3 sm:hidden">
                    {rows.length ? (
                        rows.map((item) => {
                            const status = statusMeta(
                                salesReturnStatus,
                                item.status,
                                t
                            );
                            const method = statusMeta(
                                salesReturnType,
                                item.return_type,
                                t
                            );
                            return (
                                <Link
                                    key={item.id}
                                    href={route("sales-returns.show", item.id)}
                                    className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="space-y-1">
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                {t("salesReturns.code")}
                                            </p>
                                            <p className="text-base font-semibold text-slate-900 dark:text-white">
                                                {item.code}
                                            </p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                {formatDate(item.created_at, {
                                                    dateStyle: "medium",
                                                })}
                                            </p>
                                        </div>
                                        <Badge tone={status.tone}>
                                            {status.label}
                                        </Badge>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2 text-sm text-slate-600 dark:text-slate-300">
                                        <div>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                {t("common.labels.invoice")}
                                            </p>
                                            <p className="font-medium">
                                                {item.transaction?.invoice || "-"}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                {t("common.labels.customerSingular")}
                                            </p>
                                            <p className="font-medium">
                                                {item.customer?.name ||
                                                    t("common.labels.generalCustomer")}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-end justify-between gap-3">
                                        <div>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                {t("salesReturns.method")}
                                            </p>
                                            <Badge tone={method.tone}>{method.label}</Badge>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                {t("salesReturns.amount")}
                                            </p>
                                            <p className="text-sm font-semibold text-slate-900 dark:text-white">
                                                {formatCurrency(
                                                    item.total_return_amount
                                                )}
                                            </p>
                                        </div>
                                    </div>
                                </Link>
                            );
                        })
                    ) : (
                        <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                            {t("salesReturns.empty")}
                        </div>
                    )}
                </div>

                {salesReturns.links?.length > 3 && (
                    <Pagination links={salesReturns.links} />
                )}
            </div>
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;
