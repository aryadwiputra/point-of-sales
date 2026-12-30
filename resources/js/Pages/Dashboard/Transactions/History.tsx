import { useEffect, useState } from "react";
import { Head, router, Link } from "@inertiajs/react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import PageHeader from "@/Components/UI/PageHeader";
import Button, { buttonStyles } from "@/Components/UI/Button";
import Pagination from "@/Components/App/Pagination";
import HistoryFilters from "@/Components/POS/HistoryFilters";
import HistoryTable from "@/Components/POS/HistoryTable";
import HistoryMobileList from "@/Components/POS/HistoryMobileList";
import Table from "@/Components/UI/Table";
import PaymentConfirmModal from "@/Components/POS/PaymentConfirmModal";
import { useAuthorization } from "@/Utils/authorization";
import {
    IconDatabaseOff,
    IconReceipt,
    IconFilter,
    IconDownload,
} from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

const defaultFilters = {
    invoice: "",
    start_date: "",
    end_date: "",
    warehouse_id: "",
    source: "",
};

const History = ({ transactions, filters, warehouses = [] }) => {
    const { t } = useTranslation();
    const { can } = useAuthorization();
    const canCreateSalesReturn = can("sales-returns-create");
    const canConfirmPayment = can("transactions-confirm-payment");
    const canCreateCrmCampaign = can("crm-campaigns-create");
    const [filterData, setFilterData] = useState({
        ...defaultFilters,
        ...filters,
    });
    const [showFilters, setShowFilters] = useState(false);
    const [confirmModal, setConfirmModal] = useState({
        open: false,
        transaction: null,
    });
    const [isConfirming, setIsConfirming] = useState(false);

    useEffect(() => {
        setFilterData({
            ...defaultFilters,
            ...filters,
        });
    }, [filters]);

    const handleChange = (field, value) => {
        setFilterData((prev) => ({
            ...prev,
            [field]: value,
        }));
    };

    const applyFilters = (event) => {
        event.preventDefault();
        router.get(route("transactions.history"), filterData, {
            preserveScroll: true,
            preserveState: true,
        });
        setShowFilters(false);
    };

    const resetFilters = () => {
        setFilterData(defaultFilters);
        router.get(route("transactions.history"), defaultFilters, {
            preserveScroll: true,
            preserveState: true,
            replace: true,
        });
    };

    const rows = transactions?.data ?? [];
    const links = transactions?.links ?? [];
    const currentPage = transactions?.current_page ?? 1;
    const perPage = transactions?.per_page
        ? Number(transactions?.per_page)
        : rows.length || 1;

    const hasActiveFilters =
        filterData.invoice ||
        filterData.start_date ||
        filterData.end_date ||
        filterData.warehouse_id ||
        filterData.source;

    const openConfirmModal = (transaction) => {
        setConfirmModal({ open: true, transaction });
    };

    const closeConfirmModal = () => {
        setConfirmModal({ open: false, transaction: null });
    };

    const confirmPayment = () => {
        setIsConfirming(true);
        router.patch(
            route(
                "transactions.confirm-payment",
                confirmModal.transaction.id
            ),
            {},
            {
                onSuccess: () => {
                    closeConfirmModal();
                    setIsConfirming(false);
                },
                onError: () => {
                    setIsConfirming(false);
                },
            }
        );
    };

    return (
        <>
            <Head title={t("transactions.historyTitle")} />

            <div className="space-y-6">
                <PageHeader
                    title={t("transactions.historyTitle")}
                    description={t("transactions.historyCount", { count: transactions?.total || 0 })}
                    actions={
                        <>
                            <Button
                                variant="secondary"
                                onClick={() => setShowFilters(!showFilters)}
                                className={
                                    showFilters || hasActiveFilters
                                        ? "border-primary-200 bg-primary-50 text-primary-700 dark:border-primary-800 dark:bg-primary-950/50 dark:text-primary-400"
                                        : ""
                                }
                            >
                                <IconFilter size={18} />
                                <span>{t("common.buttons.filter")}</span>
                                {hasActiveFilters && (
                                    <span className="w-2 h-2 rounded-full bg-primary-500"></span>
                                )}
                            </Button>
                            <Link
                                href={route("export.journal", {
                                    start_date: filterData.start_date || undefined,
                                    end_date: filterData.end_date || undefined,
                                    warehouse_id: filterData.warehouse_id || undefined,
                                })}
                                className={buttonStyles({ variant: "secondary" })}
                            >
                                <IconDownload size={18} />
                                <span>{t("transactions.exportJournal")}</span>
                            </Link>
                            <Link
                                href={route("transactions.index")}
                                className={buttonStyles({ className: "shadow-lg shadow-primary-500/30" })}
                            >
                                <IconReceipt size={18} />
                                <span>{t("transactions.newTransaction")}</span>
                            </Link>
                        </>
                    }
                />

                <HistoryFilters
                    showFilters={showFilters}
                    filterData={filterData}
                    warehouses={warehouses}
                    hasActiveFilters={hasActiveFilters}
                    onChange={handleChange}
                    onApply={applyFilters}
                    onReset={resetFilters}
                />

                {rows.length > 0 ? (
                    <>
                        <HistoryTable
                            rows={rows}
                            currentPage={currentPage}
                            perPage={perPage}
                            canCreateSalesReturn={canCreateSalesReturn}
                            canConfirmPayment={canConfirmPayment}
                            canCreateCrmCampaign={canCreateCrmCampaign}
                            onConfirmPayment={openConfirmModal}
                        />
                        <HistoryMobileList
                            rows={rows}
                            currentPage={currentPage}
                            perPage={perPage}
                            canCreateSalesReturn={canCreateSalesReturn}
                            canConfirmPayment={canConfirmPayment}
                            canCreateCrmCampaign={canCreateCrmCampaign}
                            onConfirmPayment={openConfirmModal}
                        />
                    </>
                ) : (
                    <Table.Card title={t("transactions.historyTitle")}>
                        <Table>
                            <Table.Tbody>
                                <Table.Empty
                                    colSpan={9}
                                    message={
                                        hasActiveFilters
                                            ? t("transactions.emptyFiltered")
                                            : t("transactions.emptyHint")
                                    }
                                >
                                    <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                                        <IconDatabaseOff
                                            size={32}
                                            className="text-slate-400"
                                            strokeWidth={1.5}
                                        />
                                    </div>
                                    <h3 className="text-lg font-medium text-slate-800 dark:text-slate-200">{t("transactions.emptyHistory")}</h3>
                                </Table.Empty>
                            </Table.Tbody>
                        </Table>
                    </Table.Card>
                )}

                {links.length > 3 && <Pagination links={links} />}
            </div>

            <PaymentConfirmModal
                open={confirmModal.open}
                transaction={confirmModal.transaction}
                isConfirming={isConfirming}
                onClose={() => {
                    if (isConfirming) return;
                    closeConfirmModal();
                }}
                onConfirm={confirmPayment}
            />
        </>
    );
};

History.layout = (page) => <DashboardLayout children={page} />;

export default History;