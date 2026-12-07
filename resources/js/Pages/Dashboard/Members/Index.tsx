import DashboardLayout from "@/Layouts/DashboardLayout";
import Pagination from "@/Components/App/Pagination";
import PageHeader from "@/Components/UI/PageHeader";
import Table from "@/Components/UI/Table";
import Select from "@/Components/UI/Select";
import SearchInput from "@/Components/UI/SearchInput";
import Field from "@/Components/UI/Field";
import { buttonStyles } from "@/Components/UI/Button";
import { Head, Link, router } from "@inertiajs/react";
import {
    IconCirclePlus,
    IconCrown,
    IconFileSearch,
    IconPencil,
    IconUsers,
} from "@tabler/icons-react";
import { formatCurrency, formatDate } from "@/Utils/format";
import { useTranslation } from "react-i18next";

export default function Index({ members, filters, tierOptions, summary }) {
    const { t } = useTranslation();
    const handleFilterChange = (key, value) => {
        router.get(
            route("members.index"),
            { ...filters, [key]: value },
            { preserveState: true, replace: true }
        );
    };

    const summaryCards = [
        {
            label: t("members.totalMember"),
            value: summary?.total_members || 0,
            helper: t("members.totalMemberHelper"),
        },
        {
            label: t("members.active"),
            value: summary?.active_members || 0,
            helper: t("members.activeHelper"),
        },
        {
            label: t("members.omzet"),
            value: formatCurrency(summary?.member_revenue || 0),
            helper: t("members.omzetHelper"),
        },
        {
            label: t("members.repeatRate"),
            value: `${summary?.repeat_rate || 0}%`,
            helper:
                summary?.top_member?.name
                    ? t("members.topMember", { name: summary.top_member.name })
                    : t("members.noTopMember"),
        },
    ];

    return (
        <>
            <Head title={t("members.title")} />

            <div className="w-full">
                <PageHeader
                    className="mb-6"
                    title={t("members.title")}
                    description={t("members.description")}
                    actions={
                        <Link
                            href={route("members.create")}
                            className={buttonStyles({
                                className: "shadow-lg shadow-primary-500/30",
                            })}
                        >
                            <IconCirclePlus size={18} />{t("members.register")}</Link>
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
                                label={t("members.searchLabel")}
                                placeholder={t("members.searchPlaceholder")}
                                inputClassName="h-11"
                            />
                        </div>

                        <Field label={t("members.tier")} className="w-full md:w-48">
                            <Select
                                value={filters.tier || ""}
                                onChange={(event) =>
                                    handleFilterChange("tier", event.target.value)
                                }
                                className="h-11"
                            >
                                <option value="">{t("members.allTiers")}</option>
                                {tierOptions.map((tier) => (
                                    <option key={tier.value} value={tier.value}>
                                        {tier.label}
                                    </option>
                                ))}
                            </Select>
                        </Field>

                        <Field label={t("common.labels.status")} className="w-full md:w-48">
                            <Select
                                value={filters.status || "active"}
                                onChange={(event) =>
                                    handleFilterChange("status", event.target.value)
                                }
                                className="h-11"
                            >
                                <option value="active">{t("members.active")}</option>
                                <option value="inactive">{t("members.inactive")}</option>
                                <option value="all">{t("common.labels.allStatus")}</option>
                            </Select>
                        </Field>
                    </div>
                </div>

                <div className="mb-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                    {summaryCards.map((card) => (
                        <div
                            key={card.label}
                            className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                        >
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                {card.label}
                            </p>
                            <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                                {card.value}
                            </p>
                            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                                {card.helper}
                            </p>
                        </div>
                    ))}
                </div>

                <Table.Card title={t("members.listTitle")}>
                    <Table>
                        <Table.Thead>
                            <Table.Tr>
                                <Table.Th>{t("common.labels.member")}</Table.Th>
                                <Table.Th>{t("members.tier")}</Table.Th>
                                <Table.Th>{t("common.labels.points")}</Table.Th>
                                <Table.Th>{t("common.labels.totalSpending")}</Table.Th>
                                <Table.Th>{t("common.labels.transactions")}</Table.Th>
                                <Table.Th>{t("members.lastPurchase")}</Table.Th>
                                <Table.Th className="w-28 text-center">{t("common.labels.action")}</Table.Th>
                            </Table.Tr>
                        </Table.Thead>
                        <Table.Tbody>
                            {members.data.length > 0 ? (
                                members.data.map((member) => (
                                    <Table.Tr key={member.id}>
                                        <Table.Td>
                                            <Link
                                                href={route("members.show", member.id)}
                                                className="font-semibold text-slate-800 hover:text-primary-600 dark:text-slate-100"
                                            >
                                                {member.name}
                                            </Link>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                {member.member_code || t("members.noMemberCode")}
                                            </p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                {member.no_telp || "-"}
                                            </p>
                                        </Table.Td>
                                        <Table.Td>
                                            <span className="inline-flex rounded-full bg-primary-100 px-2.5 py-1 text-xs font-semibold text-primary-700 dark:bg-primary-950/40 dark:text-primary-300">
                                                {member.loyalty_tier || "regular"}
                                            </span>
                                            <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                                                {member.is_loyalty_member
                                                    ? t("common.labels.active")
                                                    : t("common.labels.inactive")}
                                            </p>
                                        </Table.Td>
                                        <Table.Td>{member.loyalty_points || 0}</Table.Td>
                                        <Table.Td>
                                            {formatCurrency(
                                                member.loyalty_total_spent || 0
                                            )}
                                        </Table.Td>
                                        <Table.Td>
                                            {member.loyalty_transaction_count || 0}
                                        </Table.Td>
                                        <Table.Td>
                                            {formatDate(member.last_purchase_at, {
                                                dateStyle: "medium",
                                            })}
                                        </Table.Td>
                                        <Table.Td className="text-center">
                                            <Link
                                                href={route("members.edit", member.id)}
                                                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-warning-200 bg-warning-50 text-warning-600 hover:bg-warning-100 dark:border-warning-800 dark:bg-warning-950/30 dark:text-warning-300"
                                            >
                                                <IconPencil size={16} />
                                            </Link>
                                        </Table.Td>
                                    </Table.Tr>
                                ))
                            ) : (
                                <Table.Empty
                                    colSpan={7}
                                    message={t("members.emptyFiltered")}
                                >
                                    <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                                        <IconUsers size={28} className="text-slate-400" />
                                    </div>
                                </Table.Empty>
                            )}
                        </Table.Tbody>
                    </Table>
                </Table.Card>

                {summary?.top_member ? (
                    <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-100 text-primary-600 dark:bg-primary-950/40 dark:text-primary-300">
                                <IconCrown size={20} />
                            </div>
                            <div>
                                <p className="text-sm font-semibold text-slate-900 dark:text-white">{t("members.topBySpending")}</p>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    {summary.top_member.name} • {formatCurrency(summary.top_member.total_spent)}
                                </p>
                            </div>
                        </div>
                    </div>
                ) : null}

                {members.last_page > 1 ? <Pagination links={members.links} /> : null}

                <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900/60">
                    <div className="flex items-start gap-3">
                        <div className="rounded-xl bg-white p-2 text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                            <IconFileSearch size={18} />
                        </div>
                        <div>
                            <p className="text-sm font-semibold text-slate-900 dark:text-white">{t("members.quickHelp")}</p>
                            <p className="mt-1 text-xs leading-6 text-slate-500 dark:text-slate-400">
                                Daftarkan member baru dari halaman ini atau langsung dari POS. Untuk upgrade pelanggan biasa menjadi member, gunakan tombol upgrade di detail pelanggan atau picker pelanggan di POS.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;
