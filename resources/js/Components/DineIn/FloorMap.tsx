import Button from "@/Components/UI/Button";
import { IconArmchair, IconPencilCog, IconQrcode } from "@tabler/icons-react";
import { formatCurrency } from "@/Utils/format";
import { useTranslation } from "react-i18next";

const GRID_SIZE = 40;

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

export default function FloorMap({
    tables,
    gridWidth,
    gridHeight,
    svgRef,
    canUpdate,
    canAccess,
    canProcessBills,
    selectedTable,
    onDragStart,
    onDrop,
    onDragOver,
    onSelect,
    onOpenTable,
    onDownloadQr,
    onEdit,
}) {
    const { t } = useTranslation();
    return (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-3 sm:p-4 overflow-x-auto">
            <svg
                ref={svgRef}
                viewBox={`0 0 ${gridWidth * GRID_SIZE} ${gridHeight * GRID_SIZE}`}
                className="w-full min-h-[500px] bg-slate-50 dark:bg-slate-800 rounded-xl"
                onDrop={onDrop}
                onDragOver={onDragOver}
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
                        onDragStart={onDragStart}
                        isSelected={selectedTable?.id === table.id}
                        onClick={onSelect}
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
                                ? t("dineIn.occupiedSummary", {
                                      count: selectedTable.occupancy.guest_count ?? "-",
                                      total: formatCurrency(
                                          selectedTable.occupancy.running_total
                                      ),
                                  })
                                : selectedTable.is_active
                                  ? t("dineIn.available")
                                  : t("common.labels.inactive")}
                        </p>
                    </div>
                    <div className="flex gap-2">
                        {canProcessBills && !selectedTable.occupancy && selectedTable.is_active && (
                            <Button
                                variant="secondary"
                                onClick={() => onOpenTable(selectedTable)}
                                className="min-h-11 border-success-200 bg-success-100 text-success-700 dark:border-success-800 dark:bg-success-900/50 dark:text-success-300"
                            >
                                <IconArmchair size={16} />{t("dineIn.openTable")}</Button>
                        )}
                        {canAccess && (
                            <Button
                                variant="secondary"
                                onClick={() => onDownloadQr(selectedTable)}
                                className="min-h-11 bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                            >
                                <IconQrcode size={16} />{t("dineIn.tableQr")}</Button>
                        )}
                        {canUpdate && (
                            <Button
                                variant="secondary"
                                onClick={() => onEdit(selectedTable)}
                                className="min-h-11 border-warning-200 bg-warning-100 text-warning-700 dark:border-warning-800 dark:bg-warning-900/50 dark:text-warning-300"
                            >
                                <IconPencilCog size={16} />{t("common.buttons.edit")}</Button>
                        )}
                    </div>
                </div>
            )}
            {canUpdate && <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{t("dineIn.floorMapHint")}</p>}
        </div>
    );
}