import { useState } from "react";
import DashboardLayout from "@/Themes/Modern/Layouts/DashboardLayout";
import { Head, Link, router } from "@inertiajs/react";
import { IconButton, buttonStyles } from "@/Themes/Modern/Components/UI/Button";
import Badge from "@/Themes/Modern/Components/UI/Badge";
import Card from "@/Themes/Modern/Components/UI/Card";
import ConfirmDialog from "@/Themes/Modern/Components/UI/ConfirmDialog";
import EmptyState from "@/Themes/Modern/Components/UI/EmptyState";
import { Field } from "@/Themes/Modern/Components/UI/Field";
import SearchInput from "@/Themes/Modern/Components/UI/SearchInput";
import PageHeader from "@/Themes/Modern/Components/UI/PageHeader";
import Pagination from "@/Themes/Modern/Components/UI/Pagination";
import Select from "@/Themes/Modern/Components/UI/Select";
import Table from "@/Themes/Modern/Components/UI/Table";
import type { CustomerVoucherEntity, Paginated } from "@/Types";
import {
    IconCirclePlus,
    IconCreditCard,
    IconDatabaseOff,
    IconPencilCog,
    IconTrash,
} from "@tabler/icons-react";
import { useAuthorization } from "@/Utils/authorization";
import toast from "react-hot-toast";
import { formatCurrency, formatDateTime } from "@/Utils/format";
import { voucherStatus } from "@/Utils/status";
import { useTranslation } from "react-i18next";

type ModernTone = "neutral" | "accent" | "success" | "warning" | "danger";

const toneMap: Record<string, ModernTone> = {
    slate: "neutral",
    primary: "accent",
    success: "success",
    warning: "warning",
    danger: "danger",
    neutral: "neutral",
    accent: "accent",
};

const modernTone = (tone: string): ModernTone => toneMap[tone] ?? "neutral";

export default function Index({
    vouchers,
    filters = {},
}: {
    vouchers: Paginated<CustomerVoucherEntity>;
    filters?: { search?: string; status?: string };
}) {
    const { t } = useTranslation();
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
        toast.success(t("common.messages.deletedSuccess"));
        setConfirming(null);
    };
    return (
        <>
            <Head title={t("vouchers.customerVouchers")} />

            <div className="w-full">
                <PageHeader
                    className="mb-6"
                    title={t("vouchers.customerVouchers")}
                    description={t("vouchers.description")}
                    actions={
                        can("customer-vouchers-create") && (
                            <Link
                                href={route("customer-vouchers.create")}
                                className={buttonStyles({
                                    className: "shadow-lg shadow-[var(--m-accent)]/30",
                                })}
                            >
                                <IconCirclePlus size={18} />{t("vouchers.createVoucher")}
                            </Link>
                        )
                    }
                />

                <Card bodyClassName="p-4" className="mb-4">
                    <div className="flex flex-col gap-3 md:flex-row md:items-end">
                        <div className="w-full md:max-w-md">
                            <SearchInput
                                value={filters.search || ""}
                                onChange={(event) =>
                                    handleFilterChange("search", event.target.value)
                                }
                                label={t("vouchers.searchLabel")}
                                placeholder={t("vouchers.searchPlaceholder")}
                                inputClassName="h-11"
                            />
                        </div>
                        <Field label={t("common.labels.status")} className="w-full md:w-48">
                            <Select
                                value={filters.status || ""}
                                onChange={(event) =>
                                    handleFilterChange("status", event.target.value)
                                }
                                className="h-11"
                            >
                                <option value="">{t("common.labels.allStatus")}</option>
                                <option value="active">{t("common.labels.active")}</option>
                                <option value="scheduled">{t("vouchers.status.scheduled")}</option>
                                <option value="expired">{t("vouchers.status.expired")}</option>
                                <option value="used">{t("vouchers.usedStatus")}</option>
                                <option value="inactive">{t("common.labels.inactive")}</option>
                            </Select>
                        </Field>
                    </div>
                </Card>
                <Card title={t("vouchers.listTitle")} bodyClassName="p-0">
                    <div className="overflow-x-auto">
                        <Table>
                            <Table.Thead>
                                <Table.Tr>
                                    <Table.Th>{t("common.labels.code")}</Table.Th>
                                    <Table.Th>{t("customers.title")}</Table.Th>
                                    <Table.Th>{t("vouchers.benefit")}</Table.Th>
                                    <Table.Th>{t("common.labels.status")}</Table.Th>
                                    <Table.Th>{t("common.labels.expiry")}</Table.Th>
                                    <Table.Th className="w-28 text-center">{t("common.labels.action")}</Table.Th>
                                </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {hasData ? (
                                    vouchers.data.map((voucher) => (
                                        <Table.Tr key={voucher.id}>
                                            <Table.Td>
                                                <div className="flex items-center gap-2">
                                                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--m-accent)]/10 text-[var(--m-accent)]">
                                                        <IconCreditCard size={18} />
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-semibold text-[var(--m-text)]">
                                                            {voucher.code}
                                                        </p>
                                                        <p className="text-xs text-[var(--m-muted)]">
                                                            {voucher.name}
                                                        </p>
                                                    </div>
                                                </div>
                                            </Table.Td>
                                            <Table.Td>
                                                <div>
                                                    <p className="text-sm font-medium text-[var(--m-text)]">
                                                        {voucher.customer?.name}
                                                    </p>
                                                    <p className="text-xs text-[var(--m-muted)]">
                                                        {voucher.customer?.no_telp || "-"}
                                                    </p>
                                                </div>
                                            </Table.Td>
                                            <Table.Td>
                                                <p className="text-sm text-[var(--m-text)]">
                                                    {voucher.discount_type === "percentage"
                                                        ? `${voucher.discount_value}%`
                                                        : formatCurrency(voucher.discount_value)}
                                                </p>
                                                <p className="text-xs text-[var(--m-muted)]">
                                                    Min. {formatCurrency(voucher.minimum_order)}
                                                </p>
                                            </Table.Td>
                                            <Table.Td>
                                                <Badge tone={modernTone(voucherStatus(voucher, t).tone)}>
                                                    {voucherStatus(voucher, t).label}
                                                </Badge>
                                            </Table.Td>
                                            <Table.Td>
                                                <span className="text-sm text-[var(--m-muted)]">
                                                    {voucher.expires_at
                                                        ? formatDateTime(voucher.expires_at, {
                                                            dateStyle: "medium",
                                                            timeStyle: "short",
                                                        })
                                                        : "-"}
                                                </span>
                                            </Table.Td>
                                            <Table.Td className="text-center">
                                                <div className="flex items-center justify-center gap-2">
                                                    {can("customer-vouchers-update") && (
                                                        <Link
                                                            href={route("customer-vouchers.edit", voucher.id)}
                                                            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--m-warning)]/30 bg-[var(--m-warning)]/10 text-[var(--m-warning)] hover:bg-[var(--m-warning)]/20"
                                                        >
                                                            <IconPencilCog size={16} />
                                                        </Link>
                                                    )}
                                                    {can("customer-vouchers-delete") && (
                                                        <IconButton
                                                            label={t("common.a11y.deleteName", { name: voucher.code })}
                                                            variant="secondary"
                                                            onClick={() =>
                                                                setConfirming(voucher)
                                                            }
                                                            className="border-[var(--m-danger)]/30 bg-[var(--m-danger)]/10 text-[var(--m-danger)] hover:bg-[var(--m-danger)]/20"
                                                        >
                                                            <IconTrash size={16} />
                                                        </IconButton>
                                                    )}
                                                </div>
                                            </Table.Td>
                                        </Table.Tr>
                                    ))
                                ) : (
                                    <Table.Tbody>
                                        <Table.Tr>
                                            <Table.Td colSpan={6}>
                                                <div className="flex min-h-40 items-center justify-center px-6 py-10 text-center">
                                                    <EmptyState icon={IconDatabaseOff} title={t("vouchers.empty")} />
                                                </div>
                                            </Table.Td>
                                        </Table.Tr>
                                    </Table.Tbody>
                                )}
                            </Table.Tbody>
                        </Table>
                    </div>
                </Card>

                {vouchers.last_page > 1 && <Pagination links={vouchers.links} perPage={vouchers.per_page} />}
            </div>

            <ConfirmDialog
                open={Boolean(confirming)}
                onClose={() => setConfirming(null)}
                onConfirm={handleDelete}
                title={t("vouchers.deleteTitle")}
                description={t("vouchers.deleteDescription", { code: confirming?.code })}
            />
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;
