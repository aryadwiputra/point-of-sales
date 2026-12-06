import Button from "@/Components/UI/Button";

export default function TableFilters({
    areas,
    filterArea,
    filterStatus,
    filters,
    onFilterArea,
    onFilterStatus,
    onOccupancy,
}) {
    return (
        <div className="mb-4 flex flex-col gap-3">
            <div className="flex gap-2 flex-wrap" role="group" aria-label="Filter area meja">
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-pressed={!filterArea}
                    onClick={() => onFilterArea("")}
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
                        onClick={() => onFilterArea(area.id)}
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
                        onClick={() => onFilterStatus(status)}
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
                        onClick={() => onOccupancy(value)}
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
    );
}