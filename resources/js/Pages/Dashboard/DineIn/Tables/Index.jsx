import { useState, useRef, useCallback } from "react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, router, useForm } from "@inertiajs/react";
import Button, { IconButton } from "@/Components/UI/Button";
import {
    IconCirclePlus,
    IconDatabaseOff,
    IconPencilCog,
    IconTrash,
    IconDownload,
    IconQrcode,
    IconArmchair,
} from "@tabler/icons-react";
import Table from "@/Components/UI/Table";
import Modal from "@/Components/UI/Modal";
import ConfirmDialog from "@/Components/UI/ConfirmDialog";
import Select from "@/Components/UI/Select";
import Checkbox from "@/Components/UI/Checkbox";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import OpenTableModal from "@/Components/DineIn/OpenTableModal";
import BillDrawer from "@/Components/DineIn/BillDrawer";
import { useAuthorization } from "@/Utils/authorization";
import toast from "react-hot-toast";

const GRID_SIZE = 40;

const formatPrice = (value = 0) =>
    Number(value || 0).toLocaleString("id-ID", {
        style: "currency",
        currency: "IDR",
        minimumFractionDigits: 0,
    });

function TableShape({ table, onDragStart, isSelected, onClick }) {
    const { shape, name, is_active, occupancy } = table;
    const occupied = Boolean(occupancy);
    const colorClass = !is_active
        ? "fill-slate-200 dark:fill-slate-700"
        : occupied
          ? "fill-warning-200 dark:fill-warning-800"
          : isSelected
            ? "fill-primary-500"
            : "fill-primary-200 dark:fill-primary-800";
    const textClass = is_active
        ? "text-slate-700 dark:text-slate-200"
        : "text-slate-400 dark:text-slate-500";

    const dragProps = onDragStart
        ? { draggable: true, onDragStart: (e) => onDragStart(e, table) }
        : {};

    return (
        <g
            {...dragProps}
            role="button"
            tabIndex={0}
            aria-label={`${name}, ${is_active ? "aktif" : "nonaktif"}`}
            aria-pressed={isSelected}
            onClick={() => onClick && onClick(table)}
            onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onClick?.(table);
                }
            }}
            className="cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
        >
            {shape === "circle" ? (
                <circle
                    cx={table.pos_x * GRID_SIZE + GRID_SIZE / 2}
                    cy={table.pos_y * GRID_SIZE + GRID_SIZE / 2}
                    r={GRID_SIZE / 2 - 2}
                    className={`${colorClass} ${isSelected ? "stroke-primary-600 dark:stroke-primary-400" : "stroke-slate-300 dark:stroke-slate-600"} stroke-2 transition-colors`}
                />
            ) : (
                <rect
                    x={table.pos_x * GRID_SIZE + 1}
                    y={table.pos_y * GRID_SIZE + 1}
                    width={GRID_SIZE - 2}
                    height={GRID_SIZE - 2}
                    rx={4}
                    className={`${colorClass} ${isSelected ? "stroke-primary-600 dark:stroke-primary-400" : "stroke-slate-300 dark:stroke-slate-600"} stroke-2 transition-colors`}
                />
            )}
            <text
                x={table.pos_x * GRID_SIZE + GRID_SIZE / 2}
                y={table.pos_y * GRID_SIZE + GRID_SIZE / 2}
                textAnchor="middle"
                dominantBaseline="central"
                className={`${textClass} text-xs font-semibold pointer-events-none select-none`}
                fontSize={10}
            >
                {name}
            </text>
        </g>
    );
}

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

            patch(route("dine-tables.update", dragItem.current.id), {
                data: { ...dragItem.current, pos_x: clampedX, pos_y: clampedY },
                onSuccess: () => toast.success("Posisi meja diperbarui."),
                preserveScroll: true,
            });
            dragItem.current = null;
        },
        [canUpdate, patch]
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
        reset({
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
            toast.success(editingTable ? "Meja berhasil diperbarui." : "Meja berhasil ditambahkan.");
            setModalOpen(false);
        };
        const onError = () => toast.error("Gagal menyimpan meja.");

        if (editingTable) {
            patch(route("dine-tables.update", editingTable.id), { onSuccess, onError });
        } else {
            post(route("dine-tables.store"), { onSuccess, onError });
        }
    };

    const handleDelete = () => {
        if (!confirmingTable) return;
        router.delete(route("dine-tables.destroy", confirmingTable.id), {
            onSuccess: () => toast.success("Meja berhasil dihapus."),
            onError: () => toast.error("Gagal menghapus meja."),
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

    const downloadQr = (table) => {
        window.open(route("dine-tables.qr", table.id), "_blank");
    };

    const tablesByArea = {};
    tables.forEach((t) => {
        const key = t.dine_area_id || "unassigned";
        if (!tablesByArea[key]) tablesByArea[key] = [];
        tablesByArea[key].push(t);
    });

    return (
        <>
            <Head title="Meja Dine-In" />

            <div className="mb-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div className="min-w-0">
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                            Meja Dine-In
                        </h1>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {tables.length} meja ditampilkan
                        </p>
                    </div>
                    <div className="flex w-full sm:w-auto flex-wrap gap-2">
                        <Button
                            variant="secondary"
                            onClick={() => setActiveView(activeView === "grid" ? "list" : "grid")}
                        >
                            {activeView === "grid" ? "Daftar" : "Peta"}
                        </Button>
                        {canCreate && (
                            <Button
                                className="shadow-lg shadow-primary-500/30"
                                onClick={openCreate}
                            >
                                <IconCirclePlus size={18} strokeWidth={1.5} />
                                Tambah Meja
                            </Button>
                        )}
                    </div>
                </div>
            </div>

            {canAccess && (
                <div className="mb-4 flex flex-col gap-3">
                    <div className="flex gap-2 flex-wrap" role="group" aria-label="Filter area meja">
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            aria-pressed={!filterArea}
                            onClick={() => handleFilterArea("")}
                            className={`min-h-11 px-3 ${
                                !filterArea
                                    ? "bg-primary-100 text-primary-700 dark:bg-primary-900/50 dark:text-primary-400"
                                    : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
                            }`}
                        >
                            Semua
                        </Button>
                        {areas.map((area) => (
                            <Button
                                key={area.id}
                                type="button"
                                variant="ghost"
                                size="sm"
                                aria-pressed={filterArea == area.id}
                                onClick={() => handleFilterArea(area.id)}
                                className={`min-h-11 px-3 ${
                                    filterArea == area.id
                                        ? "bg-primary-100 text-primary-700 dark:bg-primary-900/50 dark:text-primary-400"
                                        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
                                }`}
                            >
                                {area.name}
                            </Button>
                        ))}
                    </div>
                    <div className="flex gap-2 flex-wrap" role="group" aria-label="Filter status meja">
                        {[['all', 'Semua status'], ['active', 'Aktif'], ['inactive', 'Nonaktif']].map(([status, label]) => (
                            <Button
                                key={status}
                                type="button"
                                variant="ghost"
                                size="sm"
                                aria-pressed={filterStatus === status}
                                onClick={() => handleFilterStatus(status)}
                                className={`min-h-11 px-3 ${
                                    filterStatus === status
                                        ? "bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900"
                                        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
                                }`}
                            >
                                {label}
                            </Button>
                        ))}
                    </div>
                    <div className="flex gap-2 flex-wrap" role="group" aria-label="Filter okupansi meja">
                        {[["all", "Semua okupansi"], ["available", "Tersedia"], ["occupied", "Terisi"]].map(([value, label]) => (
                            <Button
                                key={value}
                                type="button"
                                variant="ghost"
                                size="sm"
                                aria-pressed={(filters?.occupancy ?? "all") === value}
                                onClick={() =>
                                    router.get(
                                        route("dine-tables.index"),
                                        {
                                            ...(filterArea ? { area_id: filterArea } : {}),
                                            ...(filterStatus !== "all" ? { is_active: filterStatus } : {}),
                                            ...(value !== "all" ? { occupancy: value } : {}),
                                        },
                                        { preserveScroll: true, preserveState: true }
                                    )
                                }
                                className={`min-h-11 px-3 ${
                                    (filters?.occupancy ?? "all") === value
                                        ? "bg-primary-100 text-primary-700 dark:bg-primary-900/50 dark:text-primary-400"
                                        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
                                }`}
                            >
                                {label}
                            </Button>
                        ))}
                    </div>
                </div>
            )}

            {tables.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
                    <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
                        <IconDatabaseOff size={32} className="text-slate-400" strokeWidth={1.5} />
                    </div>
                    <h3 className="text-lg font-medium text-slate-800 dark:text-slate-200 mb-1">
                        {filterArea || filterStatus !== "all" ? "Tidak Ada Meja yang Cocok" : "Belum Ada Meja"}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-4 text-center px-4">
                        {filterArea || filterStatus !== "all" ? "Coba ubah filter area atau status." : "Tambahkan meja dine-in pertama Anda."}
                    </p>
                    {canCreate && !filterArea && filterStatus === "all" && (
                        <Button onClick={openCreate}>
                            <IconCirclePlus size={18} />
                            Tambah Meja
                        </Button>
                    )}
                </div>
            ) : activeView === "grid" ? (
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3 sm:p-4 overflow-x-auto">
                    <svg
                        ref={svgRef}
                        viewBox={`0 0 ${gridWidth * GRID_SIZE} ${gridHeight * GRID_SIZE}`}
                        className="w-full min-h-[500px] bg-slate-50 dark:bg-slate-800 rounded-xl"
                        onDrop={handleDrop}
                        onDragOver={handleDragOver}
                    >
                        {Array.from({ length: gridWidth }, (_, col) =>
                            Array.from({ length: gridHeight }, (_, row) => (
                                <rect
                                    key={`${col}-${row}`}
                                    x={col * GRID_SIZE}
                                    y={row * GRID_SIZE}
                                    width={GRID_SIZE}
                                    height={GRID_SIZE}
                                    className="fill-transparent stroke-slate-200 dark:stroke-slate-700"
                                    strokeWidth={0.5}
                                />
                            ))
                        )}
                        {tables.map((table) => (
                            <TableShape
                                key={table.id}
                                table={table}
                                onDragStart={canUpdate ? handleDragStart : null}
                                isSelected={selectedTable?.id === table.id}
                                onClick={(t) => {
                                    setSelectedTable(t);
                                    const session = sessionsById[t.id];
                                    if (session && canProcessBills) {
                                        setActiveSessionId(session.id);
                                        setSelectedBillId(
                                            (session.bills ?? []).find((bill) => bill.status === "open")?.id ?? null
                                        );
                                    }
                                }}
                            />
                        ))}
                    </svg>
                    {selectedTable && (
                        <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-700 p-3" aria-live="polite">
                            <div>
                                <p className="font-medium text-slate-800 dark:text-slate-200">{selectedTable.name}</p>
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    {selectedTable.area?.name ?? "Tanpa area"} · {selectedTable.capacity} orang ·{" "}
                                    {selectedTable.occupancy
                                        ? `Terisi · ${selectedTable.occupancy.guest_count ?? "-"} tamu · ${formatPrice(selectedTable.occupancy.running_total)}`
                                        : selectedTable.is_active
                                          ? "Tersedia"
                                          : "Nonaktif"}
                                </p>
                            </div>
                            <div className="flex gap-2">
                                {canProcessBills && !selectedTable.occupancy && selectedTable.is_active && (
                                    <Button
                                        variant="secondary"
                                        onClick={() => setOpenTableTarget(selectedTable)}
                                        className="min-h-11 border-success-200 bg-success-100 text-success-700 dark:border-success-800 dark:bg-success-900/50 dark:text-success-300"
                                    >
                                        <IconArmchair size={16} />
                                        Buka Meja
                                    </Button>
                                )}
                                {canAccess && (
                                    <Button
                                        variant="secondary"
                                        onClick={() => downloadQr(selectedTable)}
                                        className="min-h-11 bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                    >
                                        <IconQrcode size={16} />
                                        QR Meja
                                    </Button>
                                )}
                                {canUpdate && (
                                    <Button
                                        variant="secondary"
                                        onClick={() => openEdit(selectedTable)}
                                        className="min-h-11 border-warning-200 bg-warning-100 text-warning-700 dark:border-warning-800 dark:bg-warning-900/50 dark:text-warning-300"
                                    >
                                        <IconPencilCog size={16} />
                                        Edit
                                    </Button>
                                )}
                            </div>
                        </div>
                    )}
                    {canUpdate && <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Pilih meja untuk melihat aksi. Seret meja untuk memindahkan atau atur posisi melalui Edit.</p>}
                </div>
            ) : tables.length > 0 ? (
                <Table.Card title={"Daftar Meja"}>
                    <Table>
                        <Table.Thead>
                            <tr>
                                <Table.Th>Meja</Table.Th>
                                <Table.Th>Area</Table.Th>
                                <Table.Th>Kapasitas</Table.Th>
                                <Table.Th>Status</Table.Th>
                                <Table.Th></Table.Th>
                            </tr>
                        </Table.Thead>
                        <Table.Tbody>
                            {tables.map((table) => (
                                <tr
                                    className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                                    key={table.id}
                                >
                                    <Table.Td>
                                        <div className="flex items-center gap-2">
                                            <span className={`inline-block w-3 h-3 rounded-sm ${table.shape === "circle" ? "rounded-full" : ""} ${table.is_active ? "bg-primary-500" : "bg-slate-300 dark:bg-slate-600"}`} />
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
                                            {table.is_active ? "Aktif" : "Nonaktif"}
                                        </span>
                                    </Table.Td>
                                    <Table.Td>
                                        <div className="flex gap-2 justify-end">
                                            {canAccess && (
                                                <IconButton
                                                    label={`Buka QR ${table.name}`}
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
                                                    label={`Hapus ${table.name}`}
                                                    variant="secondary"
                                                    onClick={() => setConfirmingTable(table)}
                                                    className="bg-danger-100 text-danger-600 hover:bg-danger-200 dark:border-danger-800 dark:bg-danger-900/50 dark:text-danger-400"
                                                >
                                                    <IconTrash size={16} strokeWidth={1.5} />
                                                </IconButton>
                                            )}
                                        </div>
                                    </Table.Td>
                                </tr>
                            ))}
                        </Table.Tbody>
                    </Table>
                </Table.Card>
            ) : (
                <div className="flex flex-col items-center justify-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
                    <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
                        <IconDatabaseOff size={32} className="text-slate-400" strokeWidth={1.5} />
                    </div>
                    <h3 className="text-lg font-medium text-slate-800 dark:text-slate-200 mb-1">
                        Belum Ada Meja
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                        Tambahkan meja dine-in pertama Anda.
                    </p>
                    {canCreate && (
                        <Button onClick={openCreate}>
                            <IconCirclePlus size={18} />
                            Tambah Meja
                        </Button>
                    )}
                </div>
            )}

            <Modal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editingTable ? `Edit Meja: ${editingTable.name}` : "Tambah Meja"}
                size="2xl"
            >
                <form onSubmit={submit} className="space-y-4">
                    <Field label="Nama Meja" error={errors.name} required>
                        <Input
                            value={data.name}
                            onChange={(e) => setData("name", e.target.value)}
                            placeholder="Contoh: M1, Outdoor-1"
                            required
                        />
                    </Field>
                    <Field label="Area" error={errors.dine_area_id}>
                        <Select
                            value={data.dine_area_id}
                            onChange={(e) => setData("dine_area_id", e.target.value)}
                        >
                            <option value="">Tanpa Area</option>
                            {areas.map((area) => (
                                <option key={area.id} value={area.id}>
                                    {area.name}
                                </option>
                            ))}
                        </Select>
                    </Field>
                    <div className="grid grid-cols-2 gap-4">
                        <Field label="Kapasitas (org)" error={errors.capacity}>
                            <Input
                                type="number"
                                min="1"
                                value={data.capacity}
                                onChange={(e) => setData("capacity", parseInt(e.target.value) || 1)}
                            />
                        </Field>
                        <Field label="Bentuk">
                            <Select
                                value={data.shape}
                                onChange={(e) => setData("shape", e.target.value)}
                            >
                                <option value="square">Kotak</option>
                                <option value="circle">Bulat</option>
                            </Select>
                        </Field>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <Field label="Posisi X" error={errors.pos_x}>
                            <Input
                                type="number"
                                min="0"
                                max={gridWidth - 1}
                                value={data.pos_x}
                                onChange={(e) => setData("pos_x", parseInt(e.target.value) || 0)}
                            />
                        </Field>
                        <Field label="Posisi Y" error={errors.pos_y}>
                            <Input
                                type="number"
                                min="0"
                                max={gridHeight - 1}
                                value={data.pos_y}
                                onChange={(e) => setData("pos_y", parseInt(e.target.value) || 0)}
                            />
                        </Field>
                    </div>
                    <label className="flex items-center gap-3 cursor-pointer">
                        <Checkbox
                            checked={data.is_active}
                            onChange={(e) => setData("is_active", e.target.checked)}
                        />
                        <span className="text-sm text-slate-700 dark:text-slate-300">
                            Meja aktif
                        </span>
                    </label>
                    <div className="flex justify-end gap-3 pt-2">
                        <Button variant="secondary" onClick={() => setModalOpen(false)}>
                            Batal
                        </Button>
                        <Button type="submit" loading={processing}>
                            {editingTable ? "Perbarui" : "Simpan"}
                        </Button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                open={Boolean(confirmingTable)}
                onClose={() => setConfirmingTable(null)}
                onConfirm={handleDelete}
                title="Hapus Meja"
                description={`Hapus meja "${confirmingTable?.name}"?`}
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
