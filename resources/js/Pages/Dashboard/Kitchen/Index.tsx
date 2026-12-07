import { useCallback, useEffect, useRef, useState } from "react";
import { Head, Link } from "@inertiajs/react";
import { get, patch, post } from "@/Services/http";
import toast from "react-hot-toast";
import { IconRefresh, IconSettings, IconToolsKitchen2 } from "@tabler/icons-react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import PageHeader from "@/Components/UI/PageHeader";
import Button, { buttonStyles } from "@/Components/UI/Button";
import StationTabs from "@/Components/Kitchen/StationTabs";
import TicketCard from "@/Components/Kitchen/TicketCard";
import { useTranslation } from "react-i18next";

import { formatTime } from "@/Utils/format";
const POLL_INTERVAL = 5000;

const COLUMNS = [
    { key: "queued", titleKey: "kitchen.queued" },
    { key: "cooking", titleKey: "kitchen.cooking" },
    { key: "ready", titleKey: "kitchen.ready" },
];

function columnFor(ticket) {
    if (ticket.status === "ready") {
        return "ready";
    }

    if ((ticket.items ?? []).some((item) => item.status === "queued")) {
        return "queued";
    }

    return "cooking";
}

export default function Index({
    stations = [],
    selectedStationId = null,
    enabled = true,
    canManage = false,
}) {
    const { t } = useTranslation();
    const [stationId, setStationId] = useState(selectedStationId);
    const [tickets, setTickets] = useState([]);
    const [boardEnabled, setBoardEnabled] = useState(enabled);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [busyKey, setBusyKey] = useState(null);
    const [lastUpdated, setLastUpdated] = useState(null);
    const [now, setNow] = useState(() => Date.now());
    const [newCount, setNewCount] = useState(0);
    const knownIds = useRef(null);

    const fetchBoard = useCallback(async () => {
        try {
            const { data } = await get(route("kitchen.board"), {
                params: stationId ? { station: stationId } : {},
            });

            const nextTickets = data.tickets ?? [];
            const nextIds = nextTickets.map((ticket) => ticket.id);

            if (knownIds.current) {
                const added = nextIds.filter((id) => !knownIds.current.has(id)).length;
                if (added > 0) {
                    setNewCount((count) => count + added);
                }
            }

            knownIds.current = new Set(nextIds);
            setTickets(nextTickets);
            setBoardEnabled(Boolean(data.enabled));
            setLastUpdated(new Date());
            setError("");
        } catch (requestError) {
            setError((requestError as { response?: { data?: { message?: string } } })?.response?.data?.message ?? t("kitchen.boardLoadFailed"));
        } finally {
            setLoading(false);
        }
    }, [stationId, t]);

    useEffect(() => {
        fetchBoard();
    }, [fetchBoard]);

    useEffect(() => {
        const timer = window.setInterval(() => {
            if (!document.hidden) {
                fetchBoard();
            }
        }, POLL_INTERVAL);

        const onVisibilityChange = () => {
            if (!document.hidden) {
                fetchBoard();
            }
        };

        document.addEventListener("visibilitychange", onVisibilityChange);

        return () => {
            window.clearInterval(timer);
            document.removeEventListener("visibilitychange", onVisibilityChange);
        };
    }, [fetchBoard]);

    useEffect(() => {
        const timer = window.setInterval(() => setNow(Date.now()), 1000);

        return () => window.clearInterval(timer);
    }, []);

    useEffect(() => {
        if (newCount === 0) {
            return undefined;
        }

        const timer = window.setTimeout(() => setNewCount(0), 10000);

        return () => window.clearTimeout(timer);
    }, [newCount]);

    const runAction = async (key, request) => {
        setBusyKey(key);

        try {
            await request();
            await fetchBoard();
            toast.success(t("kitchen.statusUpdated"));
        } catch (requestError) {
            toast.error((requestError as { response?: { data?: { message?: string } } })?.response?.data?.message ?? t("kitchen.statusUpdateFailed"));
        } finally {
            setBusyKey(null);
        }
    };

    const updateItemStatus = (itemId, status) =>
        runAction(`item-${itemId}`, () => patch(route("kitchen.items.status", itemId), { status }));

    const startTicket = (ticketId) =>
        runAction(`ticket-${ticketId}`, () => post(route("kitchen.tickets.cooking", ticketId)));

    const readyTicket = (ticketId) =>
        runAction(`ticket-${ticketId}`, () => post(route("kitchen.tickets.ready", ticketId)));

    const clearTicket = (ticketId) =>
        runAction(`ticket-${ticketId}`, () => post(route("kitchen.tickets.clear", ticketId)));

    const grouped = { queued: [], cooking: [], ready: [] };
    tickets.forEach((ticket) => grouped[columnFor(ticket)].push(ticket));

    return (
        <DashboardLayout>
            <Head title={t("kitchen.title")} />

            <div className="space-y-4">
                <PageHeader
                    title={t("kitchen.title")}
                    description={t("kitchen.subtitle")}
                    actions={
                        <>
                            {newCount > 0 ? (
                                <span className="rounded-full bg-primary-50 px-2.5 py-1 text-xs font-semibold text-primary-700">
                                    {newCount} tiket baru
                                </span>
                            ) : null}
                            <Button variant="secondary" onClick={fetchBoard}>
                                <IconRefresh size={16} strokeWidth={1.8} />{t("kitchen.refresh")}</Button>
                            {canManage ? (
                                <Link
                                    href={route("kitchen.stations.index")}
                                    className={buttonStyles({ variant: "secondary" })}
                                >
                                    <IconSettings size={16} strokeWidth={1.8} />{t("kitchen.manageStations")}</Link>
                            ) : null}
                        </>
                    }
                />

                <StationTabs stations={stations} selectedStationId={stationId} onSelect={setStationId} />

                {!boardEnabled ? (
                    <div className="rounded-lg border border-warning-200 bg-warning-50 px-3 py-2 text-sm text-warning-800 dark:border-warning-900 dark:bg-warning-950/30 dark:text-warning-300">
                        Kitchen display sedang dinonaktifkan. Tiket baru tidak dibuat sampai admin mengaktifkannya kembali.
                    </div>
                ) : null}

                {error ? (
                    <div className="rounded-lg border border-danger-200 bg-danger-50 px-3 py-2 text-sm text-danger-800 dark:border-danger-900 dark:bg-danger-950/30 dark:text-danger-300">
                        {error}
                    </div>
                ) : null}

                {stations.length === 0 ? (
                    <div className="rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
                        <IconToolsKitchen2 size={36} strokeWidth={1.5} className="mx-auto text-slate-400 dark:text-slate-500" />
                        <p className="mt-3 font-semibold text-slate-800 dark:text-slate-200">{t("kitchen.noStations")}</p>
                        <p className="text-sm text-slate-600 dark:text-slate-400">{t("kitchen.noStationsHint")}</p>
                    </div>
                ) : (
                    <div className="grid gap-4 lg:grid-cols-3">
                        {COLUMNS.map((column) => (
                            <section key={column.key} className="rounded-xl bg-slate-100 p-3 dark:bg-slate-800/60">
                                <h2 className="flex items-center justify-between text-sm font-bold uppercase tracking-wide text-slate-700 dark:text-slate-300">
                                    {t(column.titleKey)}
                                    <span className="rounded-full bg-white px-2 py-0.5 text-xs text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                                        {grouped[column.key].length}
                                    </span>
                                </h2>
                                <div className="mt-3 space-y-3">
                                    {loading && grouped[column.key].length === 0 ? (
                                        <p className="text-sm text-slate-500 dark:text-slate-400">{t("common.labels.loading")}</p>
                                    ) : null}
                                    {grouped[column.key].map((ticket) => (
                                        <TicketCard
                                            key={ticket.id}
                                            ticket={ticket}
                                            now={now}
                                            busy={busyKey !== null}
                                            onItemStatus={updateItemStatus}
                                            onTicketCooking={startTicket}
                                            onTicketReady={readyTicket}
                                            onTicketClear={clearTicket}
                                        />
                                    ))}
                                    {!loading && grouped[column.key].length === 0 ? (
                                        <p className="text-sm text-slate-500">{t("kitchen.noTickets")}</p>
                                    ) : null}
                                </div>
                            </section>
                        ))}
                    </div>
                )}

                <p className="text-xs text-slate-500">
                    {t("kitchen.lastUpdated")} {lastUpdated ? formatTime(lastUpdated) : "-"}
                </p>
            </div>
        </DashboardLayout>
    );
}