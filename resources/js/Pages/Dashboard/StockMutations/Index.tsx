
import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, router } from "@inertiajs/react";
import Field from "@/Components/UI/Field";
import DateInput from "@/Components/UI/DateInput";
import Select from "@/Components/UI/Select";
import Table from "@/Components/UI/Table";
import PageHeader from "@/Components/UI/PageHeader";
import Pagination from "@/Components/App/Pagination";
import { formatDateTime } from "@/Utils/format";
import { IconHistory } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export default function Index({ stockMutations, products, warehouses = [], filters }) {
    const { t } = useTranslation();
    const updateFilter = (key, value) => {
        router.get(
            route("stock-mutations.index"),
            {
                ...filters,
                [key]: value,
            },
            {
                preserveState: true,
                replace: true,
            }
        );
    };

    return (
        <>
            <Head title={t("stockMutations.pageTitle")} />

            <PageHeader
                className="mb-6"
                title={t("stockMutations.pageTitle")}
                description={t("stockMutations.subtitle")}
            />

            <div className="mb-4 grid grid-cols-1 items-end gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 md:grid-cols-5">
                <Field label={t("products.title")}>
                    <Select
                        value={filters.product_id || ""}
                        onChange={(event) =>
                            updateFilter("product_id", event.target.value)
                        }
                        className="h-11"
                    >
                        <option value="">{t("stockMutations.allProducts")}</option>
                        {products.map((product) => (
                            <option key={product.id} value={product.id}>
                                {product.title}
                            </option>
                        ))}
                    </Select>
                </Field>

                <Field label={t("common.labels.type")}>
                    <Select
                        value={filters.mutation_type || ""}
                        onChange={(event) =>
                            updateFilter("mutation_type", event.target.value)
                        }
                        className="h-11"
                    >
                        <option value="">{t("common.labels.allTypes")}</option>
                        <option value="in">{t("stockMutations.typeIn")}</option>
                        <option value="out">{t("stockMutations.typeOut")}</option>
                        <option value="adjustment">{t("stockMutations.typeAdjustment")}</option>
                    </Select>
                </Field>

                <Field label={t("stockOpnames.warehouse")}>
                    <Select
                        value={filters.warehouse_id || ""}
                        onChange={(event) => updateFilter("warehouse_id", event.target.value)}
                        className="h-11"
                    >
                        <option value="">{t("stockOpnames.allWarehouses")}</option>
                        {warehouses.map((w) => (
                            <option key={w.id} value={w.id}>{w.code} — {w.name}</option>
                        ))}
                    </Select>
                </Field>

                <Field label={t("stockOpnames.fromDate")}>
                    <DateInput
                        
                        value={filters.date_from || ""}
                        onChange={(event) =>
                            updateFilter("date_from", event.target.value)
                        }
                        className="h-11"
                    />
                </Field>

                <Field label={t("stockOpnames.toDate")}>
                    <DateInput
                        
                        value={filters.date_to || ""}
                        onChange={(event) =>
                            updateFilter("date_to", event.target.value)
                        }
                        className="h-11"
                    />
                </Field>
            </div>

            <Table.Card title={t("stockMutations.historyTitle")}>
                <Table>
                    <Table.Thead>
                        <Table.Tr>
                            <Table.Th>{t("products.title")}</Table.Th>
                            <Table.Th>{t("common.labels.type")}</Table.Th>
                            <Table.Th>{t("common.labels.quantity")}</Table.Th>
                            <Table.Th>{t("stockMutations.beforeAfter")}</Table.Th>
                            <Table.Th>{t("stockOpnames.warehouse")}</Table.Th>
                            <Table.Th>{t("stockMutations.reference")}</Table.Th>
                            <Table.Th>{t("stockOpnames.createdBy")}</Table.Th>
                            <Table.Th>{t("stockMutations.time")}</Table.Th>
                        </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                        {stockMutations.data.length > 0 ? (
                            stockMutations.data.map((mutation) => (
                                <Table.Tr
                                    key={mutation.id}
                                    className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                                >
                                    <Table.Td>
                                        <div>
                                            <p className="font-medium text-slate-800 dark:text-slate-200">
                                                {mutation.product?.title || "-"}
                                            </p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                {mutation.product?.barcode || mutation.product?.sku || "-"}
                                            </p>
                                        </div>
                                    </Table.Td>
                                    <Table.Td>
                                        <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                            {mutation.mutation_type}
                                        </span>
                                    </Table.Td>
                                    <Table.Td>{mutation.qty}</Table.Td>
                                    <Table.Td>
                                        {mutation.stock_before} → {mutation.stock_after}
                                    </Table.Td>
                                    <Table.Td>{mutation.warehouse?.name || "-"}</Table.Td>
                                    <Table.Td>
                                        <div>
                                            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                                {mutation.reference_type}
                                            </p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                {mutation.notes || "-"}
                                            </p>
                                        </div>
                                    </Table.Td>
                                    <Table.Td>{mutation.creator?.name || "-"}</Table.Td>
                                    <Table.Td>{formatDateTime(mutation.created_at, { dateStyle: "medium", timeStyle: "short" })}</Table.Td>
                                </Table.Tr>
                            ))
                        ) : (
                                <Table.Empty
                                    colSpan={8}
                                message={
                                    <div className="text-slate-500 dark:text-slate-400">{t("stockMutations.empty")}</div>
                                }
                            >
                                <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                                    <IconHistory size={28} className="text-slate-400" />
                                </div>
                            </Table.Empty>
                        )}
                    </Table.Tbody>
                </Table>
            </Table.Card>

            {stockMutations.last_page > 1 && (
                <Pagination links={stockMutations.links} />
            )}
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;
