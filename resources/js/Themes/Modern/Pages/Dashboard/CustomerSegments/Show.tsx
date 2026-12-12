import { useState } from "react";
import DashboardLayout from "@/Themes/Modern/Layouts/DashboardLayout";
import { Head, Link, router, useForm } from "@inertiajs/react";
import Button, { IconButton } from "@/Themes/Modern/Components/UI/Button";
import ConfirmDialog from "@/Themes/Modern/Components/UI/ConfirmDialog";
import Card from "@/Themes/Modern/Components/UI/Card";
import EmptyState from "@/Themes/Modern/Components/UI/EmptyState";
import Badge from "@/Themes/Modern/Components/UI/Badge";
import { Field } from "@/Themes/Modern/Components/UI/Field";
import Select from "@/Themes/Modern/Components/UI/Select";
import Table from "@/Themes/Modern/Components/UI/Table";
import PageHeader from "@/Themes/Modern/Components/UI/PageHeader";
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
                <Link href={route("customer-segments.index")} className="mb-3 inline-flex items-center gap-2 text-sm text-[var(--m-muted)] hover:text-[var(--m-accent)]">
                    <IconArrowLeft size={16} />{t("segments.back")}
                </Link>

                <PageHeader
                    title={segment.name}
                    description={segment.description || t("segments.crmFallback")}
                    actions={
                        <div className="grid gap-3 sm:grid-cols-3">
                            <div className="rounded-xl bg-[var(--m-surface-solid)] px-4 py-3 shadow-[var(--m-shadow-soft)] ring-1 ring-[var(--m-border)]">
                                <p className="text-xs uppercase tracking-wide text-[var(--m-muted)]">{t("common.labels.total")}</p>
                                <p className="mt-1 text-xl font-bold text-[var(--m-text)]">{segment.stats.total_members}</p>
                            </div>
                            <div className="rounded-xl bg-[var(--m-surface-solid)] px-4 py-3 shadow-[var(--m-shadow-soft)] ring-1 ring-[var(--m-border)]">
                                <p className="text-xs uppercase tracking-wide text-[var(--m-muted)]">{t("segments.typeManual")}</p>
                                <p className="mt-1 text-xl font-bold text-[var(--m-text)]">{segment.stats.manual_members}</p>
                            </div>
                            <div className="rounded-xl bg-[var(--m-surface-solid)] px-4 py-3 shadow-[var(--m-shadow-soft)] ring-1 ring-[var(--m-border)]">
                                <p className="text-xs uppercase tracking-wide text-[var(--m-muted)]">{t("segments.typeAutoShort")}</p>
                                <p className="mt-1 text-xl font-bold text-[var(--m-text)]">{segment.stats.auto_members}</p>
                            </div>
                        </div>
                    }
                >
                    <div className="mt-2">
                        <Badge tone="neutral">{segment.type}</Badge>
                    </div>
                </PageHeader>
            </div>
            <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
                <Card title={t("segments.membersTitle")} bodyClassName="p-0">
                    <div className="overflow-x-auto">
                        <Table>
                            <Table.Thead>
                                <Table.Tr>
                                    <Table.Th>{t("common.labels.customer")}</Table.Th>
                                    <Table.Th>{t("segments.source")}</Table.Th>
                                    <Table.Th>{t("segments.matched")}</Table.Th>
                                    <Table.Th className="w-28 text-center">{t("common.labels.action")}</Table.Th>
                                </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {segment.memberships.length > 0 ? (
                                    segment.memberships.map((membership) => (
                                        <Table.Tr key={membership.id}>
                                            <Table.Td>
                                                <Link href={route("customers.show", membership.customer?.id)} className="font-semibold text-[var(--m-text)] hover:text-[var(--m-accent)]">
                                                    {membership.customer?.name || "-"}
                                                </Link>
                                                <p className="text-xs text-[var(--m-muted)]">
                                                    {membership.customer?.no_telp || "-"}
                                                </p>
                                            </Table.Td>
                                            <Table.Td>{membership.source}</Table.Td>
                                            <Table.Td>{formatDateTime(membership.matched_at, {
                                                dateStyle: "medium",
                                                timeStyle: "short",
                                            })}</Table.Td>
                                            <Table.Td className="text-center">
                                                {isManual && membership.customer ? (
                                                    <IconButton
                                                        label={t("common.a11y.deleteName", { name: membership.customer.name })}
                                                        variant="secondary"
                                                        onClick={() => setConfirming(membership)}
                                                        className="border-[var(--m-danger)]/30 bg-[var(--m-danger)]/10 text-[var(--m-danger)] hover:bg-[var(--m-danger)]/20"
                                                    >
                                                        <IconTrash size={16} />
                                                    </IconButton>
                                                ) : (
                                                    <span className="text-xs text-[var(--m-faint)]">-</span>
                                                )}
                                            </Table.Td>
                                        </Table.Tr>
                                    ))
                                ) : (
                                    <Table.Tbody>
                                        <Table.Tr>
                                            <Table.Td colSpan={4}>
                                                <div className="flex min-h-40 items-center justify-center px-6 py-10 text-center">
                                                    <EmptyState icon={IconDatabaseOff} title={t("segments.noMembers")} />
                                                </div>
                                            </Table.Td>
                                        </Table.Tr>
                                    </Table.Tbody>
                                )}
                            </Table.Tbody>
                        </Table>
                    </div>
                </Card>

                <div className="space-y-6">
                    {isManual && (
                        <Card title={t("segments.addMemberTitle")} bodyClassName="p-5">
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
                        </Card>
                    )}

                    <Card bodyClassName="p-5">
                        <div className="mb-4 flex items-center gap-2">
                            <IconUsersGroup size={18} className="text-[var(--m-accent)]" />
                            <h2 className="text-lg font-semibold text-[var(--m-text)]">{t("segments.ruleSummary")}</h2>
                        </div>
                        <dl className="space-y-3 text-sm">
                            <div className="flex items-center justify-between gap-4">
                                <dt className="text-[var(--m-muted)]">{t("segments.slug")}</dt>
                                <dd className="font-medium text-[var(--m-text)]">{segment.slug}</dd>
                            </div>
                            <div className="flex items-center justify-between gap-4">
                                <dt className="text-[var(--m-muted)]">{t("segments.ruleType")}</dt>
                                <dd className="font-medium text-[var(--m-text)]">{segment.auto_rule_type || "-"}</dd>
                            </div>
                            <div className="flex items-center justify-between gap-4">
                                <dt className="text-[var(--m-muted)]">{t("common.labels.status")}</dt>
                                <dd className="font-medium text-[var(--m-text)]">{segment.is_active ? t("common.labels.active") : t("common.labels.inactive")}</dd>
                            </div>
                        </dl>
                    </Card>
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
