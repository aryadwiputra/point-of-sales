import { useState } from "react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, Link, router, useForm } from "@inertiajs/react";
import Button, { IconButton } from "@/Components/UI/Button";
import ConfirmDialog from "@/Components/UI/ConfirmDialog";
import Field from "@/Components/UI/Field";
import Table from "@/Components/UI/Table";
import Select from "@/Components/UI/Select";
import PageHeader from "@/Components/UI/PageHeader";
import { IconArrowLeft, IconDatabaseOff, IconTrash, IconUsersGroup } from "@tabler/icons-react";
import toast from "react-hot-toast";
import { formatDateTime } from "@/Utils/format";
import { useTranslation } from "react-i18next";

export default function Show({ segment, customers = [] }) {
    const { t } = useTranslation();
    const { data, setData, post, processing } = useForm({
        customer_id: "",
    });
    const [confirming, setConfirming] = useState(null);
    const isManual = segment.type === "manual";

    const submit = (event) => {
        event.preventDefault();
        post(route("customer-segments.members.store", segment.id));
    };

    const handleDelete = () => {
        router.delete(
            route("customer-segments.members.destroy", [
                segment.id,
                confirming.customer.id,
            ])
        );
        toast.success(t("segments.memberRemoved"));
        setConfirming(null);
    };

    return (
        <>
            <Head title={segment.name} />

            <div className="mb-6">
                <Link href={route("customer-segments.index")} className="mb-3 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-primary-600">
                    <IconArrowLeft size={16} />{t("segments.back")}</Link>

                <PageHeader
                    title={segment.name}
                    description={segment.description || t("segments.crmFallback")}
                    actions={
                        <div className="grid gap-3 sm:grid-cols-3">
                            <div className="rounded-xl bg-white px-4 py-3 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
                                <p className="text-xs uppercase tracking-wide text-slate-500">{t("common.labels.total")}</p>
                                <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">{segment.stats.total_members}</p>
                            </div>
                            <div className="rounded-xl bg-white px-4 py-3 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
                                <p className="text-xs uppercase tracking-wide text-slate-500">{t("segments.typeManual")}</p>
                                <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">{segment.stats.manual_members}</p>
                            </div>
                            <div className="rounded-xl bg-white px-4 py-3 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
                                <p className="text-xs uppercase tracking-wide text-slate-500">{t("segments.typeAutoShort")}</p>
                                <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">{segment.stats.auto_members}</p>
                            </div>
                        </div>
                    }
                >
                    <div className="mt-2">
                        <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                            {segment.type}
                        </span>
                    </div>
                </PageHeader>
            </div>

            <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
                <Table.Card title={t("segments.membersTitle")}>
                    <Table>
                        <Table.Thead>
                            <Table.Tr>
                                <Table.Th>{t("common.labels.customer")}</Table.Th>
                                <Table.Th>{t("segments.source")}</Table.Th>
                                <Table.Th>{t("segments.matched")}</Table.Th>
                                <Table.Th align="center" className="w-28">{t("common.labels.action")}</Table.Th>
                            </Table.Tr>
                        </Table.Thead>
                        <Table.Tbody>
                            {segment.memberships.length > 0 ? (
                                segment.memberships.map((membership) => (
                                    <Table.Tr key={membership.id}>
                                        <Table.Td>
                                            <Link href={route("customers.show", membership.customer?.id)} className="font-semibold text-slate-800 hover:text-primary-600 dark:text-slate-100">
                                                {membership.customer?.name || "-"}
                                            </Link>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                {membership.customer?.no_telp || "-"}
                                            </p>
                                        </Table.Td>
                                        <Table.Td>{membership.source}</Table.Td>
                                        <Table.Td>{formatDateTime(membership.matched_at, {
                                            dateStyle: "medium",
                                            timeStyle: "short",
                                        })}</Table.Td>
                                        <Table.Td align="center">
                                            {isManual && membership.customer ? (
                                                <IconButton
                                                    label={t("common.a11y.deleteName", { name: membership.customer.name })}
                                                    variant="secondary"
                                                    onClick={() => setConfirming(membership)}
                                                    className="border-danger-200 bg-danger-50 text-danger-600 hover:bg-danger-100 dark:border-danger-800 dark:bg-danger-950/30 dark:text-danger-300"
                                                >
                                                    <IconTrash size={16} />
                                                </IconButton>
                                            ) : (
                                                <span className="text-xs text-slate-400">-</span>
                                            )}
                                        </Table.Td>
                                    </Table.Tr>
                                ))
                            ) : (
                                <Table.Empty colSpan={4} message={t("segments.noMembers")}>
                                    <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                                        <IconDatabaseOff size={28} className="text-slate-400" />
                                    </div>
                                </Table.Empty>
                            )}
                        </Table.Tbody>
                    </Table>
                </Table.Card>

                <div className="space-y-6">
                    {isManual && (
                        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                            <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">{t("segments.addMemberTitle")}</h2>
                            <form onSubmit={submit} className="space-y-4">
                                <Field label={t("common.labels.customer")}>
                                    <Select
                                        value={data.customer_id}
                                        onChange={(event) => setData("customer_id", event.target.value)}
                                        className="h-11"
                                    >
                                        <option value="">{t("common.placeholders.selectCustomer")}</option>
                                        {customers.map((customer) => (
                                            <option key={customer.id} value={customer.id}>
                                                {customer.name} | {customer.no_telp || "-"} | {customer.is_loyalty_member ? customer.loyalty_tier : "non-member"}
                                            </option>
                                        ))}
                                    </Select>
                                </Field>
                                <Button type="submit" fullWidth disabled={processing}>{t("segments.addToSegment")}</Button>
                            </form>
                        </div>
                    )}

                    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <div className="mb-4 flex items-center gap-2">
                            <IconUsersGroup size={18} className="text-primary-500" />
                            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{t("segments.ruleSummary")}</h2>
                        </div>
                        <dl className="space-y-3 text-sm">
                            <div className="flex items-center justify-between gap-4">
                                <dt className="text-slate-500">{t("segments.slug")}</dt>
                                <dd className="font-medium text-slate-800 dark:text-slate-200">{segment.slug}</dd>
                            </div>
                            <div className="flex items-center justify-between gap-4">
                                <dt className="text-slate-500">{t("segments.ruleType")}</dt>
                                <dd className="font-medium text-slate-800 dark:text-slate-200">{segment.auto_rule_type || "-"}</dd>
                            </div>
                            <div className="flex items-center justify-between gap-4">
                                <dt className="text-slate-500">{t("common.labels.status")}</dt>
                                <dd className="font-medium text-slate-800 dark:text-slate-200">{segment.is_active ? t("common.labels.active") : t("common.labels.inactive")}</dd>
                            </div>
                        </dl>
                    </div>
                </div>
            </div>

            <ConfirmDialog
                open={Boolean(confirming)}
                onClose={() => setConfirming(null)}
                onConfirm={handleDelete}
                title={t("segments.deleteMemberTitle")}
                description={t("segments.deleteMemberDescription", { name: confirming?.customer?.name })}
            />
        </>
    );
}

Show.layout = (page) => <DashboardLayout children={page} />;
