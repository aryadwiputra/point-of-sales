import { useState, useRef, useCallback } from "react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import PageHeader from "@/Components/UI/PageHeader";
import { Head, router, useForm } from "@inertiajs/react";
import Button, { IconButton } from "@/Components/UI/Button";
import {
    IconCirclePlus,
    IconDatabaseOff,
    IconPencilCog,
    IconTrash,
    IconDownload,
} from "@tabler/icons-react";
import Table from "@/Components/UI/Table";
import EmptyState from "@/Components/UI/EmptyState";
import ConfirmDialog from "@/Components/UI/ConfirmDialog";
import OpenTableModal from "@/Components/DineIn/OpenTableModal";
import BillDrawer from "@/Components/DineIn/BillDrawer";
import FloorMap from "@/Components/DineIn/FloorMap";
import TableFilters from "@/Components/DineIn/TableFilters";
import TableFormModal from "@/Components/DineIn/TableFormModal";
import { useAuthorization } from "@/Utils/authorization";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";

export default function Index({
    tables,
    areas,
    sessions = [],
    customers = [],
    paymentGateways = [],
    defaultPaymentGateway = "cash",
    bankAccounts = [],
    filters,
}) {
    const { t } = useTranslation();
    const { can } = useAuthorization();
    const canCreate = can("dine-tables-create");
    const canUpdate = can("dine-tables-update");
    const canDelete = can("dine-tables-delete");
    const canAccess = can("dine-tables-access");

    const [selectedTable, setSelectedTable] = useState(null);
    const [modalOpen, setModalOpen] = useState(false);
    const [editingTable, setEditingTable] = useState(null);
    const [confirmingTable, setConfirmingTable] = useState(null);
    const [filterArea, setFilterArea] = useState(filters?.area_id || "");
    const [filterStatus, setFilterStatus] = useState(filters?.is_active || "all");
    const [activeView, setActiveView] = useState("grid");
    const [openTableTarget, setOpenTableTarget] = useState(null);
    const [activeSessionId, setActiveSessionId] = useState(null);
    const [selectedBillId, setSelectedBillId] = useState(null);
    const canProcessBills = can("dine-bills-process");
    const sessionsById = Object.fromEntries((sessions ?? []).map((session) => [session.dine_table_id, session]));
    const activeSession = activeSessionId
        ? (sessions ?? []).find((session) => session.id === activeSessionId)
        : null;
    const dragItem = useRef(null);
    const svgRef = useRef(null);

    const { data, setData, post, patch, processing, errors, reset } = useForm({
        dine_area_id: "",
        name: "",
        capacity: 4,
        shape: "square",
        pos_x: 0,
        pos_y: 0,
        sort_order: 0,
        is_active: true,
    });

    const gridWidth = 25;
    const gridHeight = 15;

    const handleDragStart = (e, table) => {
        dragItem.current = table;
    };

    const handleDrop = useCallback(
        (e) => {
            e.preventDefault();
            if (!dragItem.current || !canUpdate) return;
            const rect = svgRef.current.getBoundingClientRect();
            const x = Math.round((e.clientX - rect.left) / (rect.width / gridWidth));
            const y = Math.round((e.clientY - rect.top) / (rect.height / gridHeight));
            const clampedX = Math.max(0, Math.min(gridWidth - 1, x));
            const clampedY = Math.max(0, Math.min(gridHeight - 1, y));

            setData({ ...dragItem.current, pos_x: clampedX, pos_y: clampedY });
            patch(route("dine-tables.update", dragItem.current.id), {
                onSuccess: () => toast.success(t("dineIn.tablePositionUpdated")),
                preserveScroll: true,
            });
            dragItem.current = null;
        },
        [canUpdate, patch, setData, t]
    );

    const handleDragOver = (e) => {
        e.preventDefault();
    };

    const openCreate = () => {
        setEditingTable(null);
        const occupiedPositions = new Set(tables.map((table) => `${table.pos_x},${table.pos_y}`));
        let position = { pos_x: 0, pos_y: 0 };
        for (let y = 0; y < gridHeight; y += 1) {
            const x = Array.from({ length: gridWidth }, (_, index) => index).find(
                (column) => !occupiedPositions.has(`${column},${y}`)
            );
            if (x !== undefined) {
                position = { pos_x: x, pos_y: y };
                break;
            }
        }
        reset();
        setData({
            dine_area_id: filterArea || (areas[0]?.id ?? ""),
            name: "",
            capacity: 4,
            shape: "square",
            ...position,
            sort_order: tables.length,
            is_active: true,
        });
        setModalOpen(true);
    };

    const openEdit = (table) => {
        setEditingTable(table);
        setData({
            dine_area_id: table.dine_area_id ?? "",
            name: table.name,
            capacity: table.capacity,
            shape: table.shape,
            pos_x: table.pos_x,
            pos_y: table.pos_y,
            sort_order: table.sort_order,
            is_active: table.is_active,
        });
        setModalOpen(true);
    };

    const submit = (e) => {
        e.preventDefault();
        const onSuccess = () => {
            toast.success(editingTable ? t("dineIn.tableUpdated") : t("dineIn.tableAdded"));
            setModalOpen(false);
        };
        const onError = () => toast.error(t("dineIn.tableSaveFailed"));

        if (editingTable) {
            patch(route("dine-tables.update", editingTable.id), { onSuccess, onError });
        } else {
            post(route("dine-tables.store"), { onSuccess, onError });
        }
    };

    const handleDelete = () => {
        if (!confirmingTable) return;
        router.delete(route("dine-tables.destroy", confirmingTable.id), {
            onSuccess: () => toast.success(t("dineIn.tableDeleted")),
            onError: () => toast.error(t("dineIn.tableDeleteFailed")),
            onFinish: () => setConfirmingTable(null),
        });
    };

    const applyFilters = (areaId, status) => {
        setFilterArea(areaId);
        setFilterStatus(status);
        setSelectedTable(null);
        router.get(
            route("dine-tables.index"),
            {
                ...(areaId ? { area_id: areaId } : {}),
                ...(status !== "all" ? { is_active: status } : {}),
            },
            { preserveScroll: true, preserveState: true }
        );
    };

    const handleFilterArea = (areaId) => applyFilters(areaId, filterStatus);
    const handleFilterStatus = (status) => applyFilters(filterArea, status);

    const applyOccupancy = (value) => {
        router.get(
            route("dine-tables.index"),
            {
                ...(filterArea ? { area_id: filterArea } : {}),
                ...(filterStatus !== "all" ? { is_active: filterStatus } : {}),
                ...(value !== "all" ? { occupancy: value } : {}),
            },
            { preserveScroll: true, preserveState: true }
        );
    };

    const handleSelectTable = (table) => {
        setSelectedTable(table);
        const session = sessionsById[table.id];
        if (session && canProcessBills) {
            setActiveSessionId(session.id);
            setSelectedBillId(
                (session.bills ?? []).find((bill) => bill.status === "open")?.id ?? null
            );
        }
    };

    const downloadQr = (table) => {
        window.open(route("dine-tables.qr", table.id), "_blank");
    };

    return (
        <>
            <Head title={t("dineIn.tablesTitle")} />

            <PageHeader
                className="mb-6"
                title={t("dineIn.tablesTitle")}
                description={t("dineIn.tablesShown", { count: tables.length })}
                actions={
                    <>
                        <Button
                            variant="secondary"
                            onClick={() => setActiveView(activeView === "grid" ? "list" : "grid")}
                        >
                            {activeView === "grid" ? t("dineIn.listView") : t("dineIn.mapView")}
                        </Button>
                        {canCreate && (
                            <Button
                                className="shadow-lg shadow-primary-500/30"
                                onClick={openCreate}
                            >
                                <IconCirclePlus size={18} strokeWidth={1.5} />{t("dineIn.addTable")}</Button>
                        )}
                    </>
                }
            />

            {canAccess && (
                <TableFilters
                    areas={areas}
                    filterArea={filterArea}
                    filterStatus={filterStatus}
                    filters={filters}
                    onFilterArea={handleFilterArea}
                    onFilterStatus={handleFilterStatus}
                    onOccupancy={applyOccupancy}
                />
            )}

            {tables.length === 0 ? (
                <EmptyState
                    icon={IconDatabaseOff}
                    title={
                        filterArea || filterStatus !== "all"
                            ? t("dineIn.noMatchingTables")
                            : t("dineIn.noTablesTitle")
                    }
                    description={
                        filterArea || filterStatus !== "all"
                            ? t("dineIn.adjustFilter")
                            : t("dineIn.noTablesHint")
                    }
                    className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800"
                    action={
                        canCreate &&
                        !filterArea &&
                        filterStatus === "all" && (
                            <Button onClick={openCreate}>
                                <IconCirclePlus size={18} />{t("dineIn.addTable")}</Button>
                        )
                    }
                />
            ) : activeView === "grid" ? (
                <FloorMap
                    tables={tables}
                    gridWidth={gridWidth}
                    gridHeight={gridHeight}
                    svgRef={svgRef}
                    canUpdate={canUpdate}
                    canAccess={canAccess}
                    canProcessBills={canProcessBills}
                    selectedTable={selectedTable}
                    onDragStart={canUpdate ? handleDragStart : null}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onSelect={handleSelectTable}
                    onOpenTable={setOpenTableTarget}
                    onDownloadQr={downloadQr}
                    onEdit={openEdit}
                />
            ) : tables.length > 0 ? (
                <Table.Card title={t("dineIn.tableListTitle")}>
                    <Table>
                        <Table.Thead>
                            <Table.Tr>
                                <Table.Th>{t("dineIn.table")}</Table.Th>
                                <Table.Th>{t("dineIn.area")}</Table.Th>
                                <Table.Th>{t("dineIn.capacity")}</Table.Th>
                                <Table.Th>{t("common.labels.status")}</Table.Th>
                                <Table.Th></Table.Th>
                            </Table.Tr>
                        </Table.Thead>
                        <Table.Tbody>
                            {tables.map((table) => (
                                <Table.Tr
                                    className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                                    key={table.id}
                                >
                                    <Table.Td>
                                        <div className="flex items-center gap-2">
                                            <span className={`inline-block w-3 h-3 rounded-full ${table.shape === "circle" ? "rounded-full" : ""} ${table.is_active ? "bg-primary-500" : "bg-slate-300 dark:bg-slate-600"}`} />
                                            <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                                {table.name}
                                            </span>
                                        </div>
                                    </Table.Td>
                                    <Table.Td>
                                        <span className="text-sm text-slate-500 dark:text-slate-400">
                                            {table.area?.name ?? "-"}
                                        </span>
                                    </Table.Td>
                                    <Table.Td>
                                        <span className="text-sm text-slate-500 dark:text-slate-400">
                                            {table.capacity} org
                                        </span>
                                    </Table.Td>
                                    <Table.Td>
                                        <span
                                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                                table.is_active
                                                    ? "bg-success-100 text-success-700 dark:bg-success-900/50 dark:text-success-400"
                                                    : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                                            }`}
                                        >
                                            {table.is_active ? t("common.labels.active") : t("common.labels.inactive")}
                                        </span>
                                    </Table.Td>
                                    <Table.Td>
                                        <div className="flex gap-2 justify-end">
                                            {canAccess && (
                                                <IconButton
                                                    label={t("common.a11y.openQr", { name: table.name })}
                                                    variant="secondary"
                                                    onClick={() => downloadQr(table)}
                                                    className="bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400"
                                                >
                                                    <IconDownload size={16} strokeWidth={1.5} />
                                                </IconButton>
                                            )}
                                            {canUpdate && (
                                                <IconButton
                                                    label={`Edit ${table.name}`}
                                                    variant="secondary"
                                                    onClick={() => openEdit(table)}
                                                    className="bg-warning-100 text-warning-600 hover:bg-warning-200 dark:border-warning-800 dark:bg-warning-900/50 dark:text-warning-400"
                                                >
                                                    <IconPencilCog size={16} strokeWidth={1.5} />
                                                </IconButton>
                                            )}
                                            {canDelete && (
                                                <IconButton
                                                    label={t("common.a11y.deleteName", { name: table.name })}
                                                    variant="secondary"
                                                    onClick={() => setConfirmingTable(table)}
                                                    className="bg-danger-100 text-danger-600 hover:bg-danger-200 dark:border-danger-800 dark:bg-danger-900/50 dark:text-danger-400"
                                                >
                                                    <IconTrash size={16} strokeWidth={1.5} />
                                                </IconButton>
                                            )}
                                        </div>
                                    </Table.Td>
                                </Table.Tr>
                            ))}
                        </Table.Tbody>
                    </Table>
                </Table.Card>
            ) : (
                <EmptyState
                    icon={IconDatabaseOff}
                    title={t("dineIn.noTablesTitle")}
                    description={t("dineIn.noTablesHint")}
                    className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800"
                    action={
                        canCreate && (
                            <Button onClick={openCreate}>
                                <IconCirclePlus size={18} />{t("dineIn.addTable")}</Button>
                        )
                    }
                />
            )}

            <TableFormModal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                editingTable={editingTable}
                data={data}
                setData={setData}
                errors={errors}
                processing={processing}
                onSubmit={submit}
                areas={areas}
                gridWidth={gridWidth}
                gridHeight={gridHeight}
            />

            <ConfirmDialog
                open={Boolean(confirmingTable)}
                onClose={() => setConfirmingTable(null)}
                onConfirm={handleDelete}
                title={t("dineIn.deleteTable")}
                description={t("dineIn.deleteTableDescription", { name: confirmingTable?.name })}
            />

            <OpenTableModal
                show={Boolean(openTableTarget)}
                table={openTableTarget}
                onClose={() => setOpenTableTarget(null)}
                onSuccess={() => setOpenTableTarget(null)}
            />

            <BillDrawer
                session={activeSession}
                tables={tables}
                sessions={sessions}
                customers={customers}
                paymentGateways={paymentGateways}
                defaultPaymentGateway={defaultPaymentGateway}
                bankAccounts={bankAccounts}
                selectedBillId={selectedBillId}
                onSelectBill={setSelectedBillId}
                onClose={() => {
                    setActiveSessionId(null);
                    setSelectedBillId(null);
                }}
            />
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;