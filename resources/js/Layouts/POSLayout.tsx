import { useState, useEffect } from "react";
import { usePage, Link } from "@inertiajs/react";
import { Toaster } from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { useTheme } from "@/Context/ThemeSwitcherContext";
import { useOnlineStatus } from "@/Context/OnlineStatusContext";
import {
    IconHome,
    IconHistory,
    IconSun,
    IconMoon,
    IconLogout,
    IconMenu2,
    IconX,
    IconUser,
    IconWallet,
    IconArrowsMaximize,
    IconArrowsMinimize,
    IconQuestionMark,
} from "@tabler/icons-react";
import Notification from "@/Components/App/Notification";
import { IconButton } from "@/Components/UI/Button";
import { BrandLogo, BrandMark } from "@/Components/Brand/Logo";
import { useTour } from "@/Hooks/useTour";
import i18n from "@/i18n";
import { normalizeAppearance } from "@/Themes/appearance";
import "@/Themes/Modern/styles/modern.css";
import "@/Themes/Modern/styles/legacy.css";
import POSHeader from "@/Themes/Modern/Components/App/POSHeader";
import {
    getPendingCount,
    pruneExpiredPendingTransactions,
} from "@/Utils/offlineDb";
import { formatDate, formatNumber, formatTime } from "@/Utils/format";

export default function POSLayout({ children }) {
    const { t } = useTranslation();
    const { auth, activeCashierShift, appVersion, appearance: accountAppearance } = usePage().props;
    const appearance = normalizeAppearance(accountAppearance);
    const { darkMode, mode, themeSwitcher } = useTheme();
    const { start: startTour, isActive: tourActive } = useTour("pos");
    const [pendingSyncCount, setPendingSyncCount] = useState(0);
    const isOnline = useOnlineStatus();
    const offlineScopeKey = `${auth?.user?.id ?? "guest"}:${activeCashierShift?.warehouse_id ?? "none"}`;
    const [currentTime, setCurrentTime] = useState(new Date());
    const [showMobileMenu, setShowMobileMenu] = useState(false);
    const [isFullscreen, setIsFullscreen] = useState(false);

    const toggleFullscreen = () => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
        } else {
            document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
        }
    };

    useEffect(() => {
        const handler = () => setIsFullscreen(!!document.fullscreenElement);
        document.addEventListener('fullscreenchange', handler);
        return () => document.removeEventListener('fullscreenchange', handler);
    }, []);

    // Update time every minute
    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentTime(new Date());
        }, 60000);
        return () => clearInterval(timer);
    }, []);

    // Pending offline transaction count (refresh on mount and on reconnect)
    useEffect(() => {
        const refresh = () =>
            pruneExpiredPendingTransactions()
                .then(() => getPendingCount(offlineScopeKey))
                .then(setPendingSyncCount)
                .catch(() => {});

        refresh();

        window.addEventListener("online", refresh);
        const timer = setInterval(refresh, 15000);
        return () => {
            window.removeEventListener("online", refresh);
            clearInterval(timer);
        };
    }, [offlineScopeKey]);

    return (
        <div
            className={appearance.theme === 'modern' ? 'modern-theme modern-legacy min-h-screen flex flex-col' : 'min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950'}
            data-m-mode={appearance.theme === 'modern' ? mode : undefined}
            data-color={appearance.theme === 'modern' ? appearance.color : undefined}
            data-font={appearance.theme === 'modern' ? appearance.font : undefined}
            data-density={appearance.theme === 'modern' ? appearance.density : undefined}
        >
            {/* Top Navigation Bar */}
            {appearance.theme === 'modern' ? (
                <POSHeader
                    auth={auth}
                    shift={activeCashierShift}
                    currentTime={currentTime}
                    isFullscreen={isFullscreen}
                    onToggleFullscreen={toggleFullscreen}
                    darkMode={darkMode}
                    onToggleTheme={themeSwitcher}
                    onStartTour={startTour}
                    tourActive={tourActive}
                />
            ) : (
            <header className="sticky top-0 z-50 h-16 flex items-center justify-between px-4 lg:px-6 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shadow-sm">
                {/* Left Section - Logo & Time */}
                <div className="flex items-center gap-4 lg:gap-6">
                    {/* Mobile Menu Toggle */}
                    <IconButton
                        label={showMobileMenu ? t("common.closeMenu") : t("common.openMenu")}
                        variant="ghost"
                        onClick={() => setShowMobileMenu(!showMobileMenu)}
                        className="lg:hidden min-w-touch min-h-touch"
                    >
                        {showMobileMenu ? (
                            <IconX
                                size={22}
                                className="text-slate-600 dark:text-slate-400"
                            />
                        ) : (
                            <IconMenu2
                                size={22}
                                className="text-slate-600 dark:text-slate-400"
                            />
                        )}
                    </IconButton>

                    {/* Logo */}
                    <Link href={route("dashboard")} className="flex items-center">
                        <BrandLogo height={40} className="hidden sm:block" />
                        <BrandMark size={28} className="sm:hidden" />
                    </Link>

                    {/* Divider */}
                    <div className="hidden md:block w-px h-8 bg-slate-200 dark:bg-slate-700" />

                    {/* Time & Date */}
                    <div className="hidden md:flex items-center gap-3">
                        <div className="text-2xl font-semibold text-slate-800 dark:text-white tabular-nums">
                            {formatTime(currentTime)}
                        </div>
                        <div className="text-sm text-slate-500 dark:text-slate-400">
                            {formatDate(currentTime, { weekday: "long", day: "numeric" })}
                        </div>
                    </div>
                </div>

                {/* Right Section - Actions & User */}
                <div className="flex items-center gap-2 lg:gap-3">
                    {/* Quick Actions */}
                    <nav className="hidden lg:flex items-center gap-1">
                        <Link
                            href={route("dashboard")}
                            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors"
                        >
                            <IconHome size={18} />
                            <span>{t("common.dashboard")}</span>
                        </Link>
                        <Link
                            href={route("transactions.history")}
                            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors"
                        >
                            <IconHistory size={18} />
                            <span>{t("common.history")}</span>
                        </Link>
                    </nav>

                    {/* Divider */}
                    <div className="hidden lg:block w-px h-8 bg-slate-200 dark:bg-slate-700" />

                    {/* Notifications (desktop) */}
                    <div className="hidden md:flex">
                        <Notification />
                    </div>

                    {/* Version */}
                    <span className="hidden lg:block text-[11px] text-slate-400 dark:text-slate-600 font-mono">
                        {appVersion}
                    </span>

                    {/* Tour Guide */}
                    <IconButton
                        label={i18n.t("tour.button")}
                        variant="ghost"
                        onClick={startTour}
                        disabled={tourActive}
                        className="min-w-touch min-h-touch"
                    >
                        <IconQuestionMark size={20} className="text-slate-500" />
                    </IconButton>

                    {/* Fullscreen Toggle */}
                    <IconButton
                        label={isFullscreen ? t("common.exitFullscreen") : t("common.fullscreen")}
                        variant="ghost"
                        onClick={toggleFullscreen}
                        className="min-w-touch min-h-touch"
                    >
                        {isFullscreen ? (
                            <IconArrowsMinimize size={20} className="text-slate-500" />
                        ) : (
                            <IconArrowsMaximize size={20} className="text-slate-500" />
                        )}
                    </IconButton>

                    {/* Theme Toggle */}
                    <IconButton
                        label={darkMode ? t("common.lightMode") : t("common.darkMode")}
                        variant="ghost"
                        onClick={themeSwitcher}
                        className="min-w-touch min-h-touch"
                    >
                        {darkMode ? (
                            <IconSun size={20} className="text-warning-500" />
                        ) : (
                            <IconMoon size={20} className="text-slate-500" />
                        )}
                    </IconButton>

                    {/* Notifications (mobile) */}
                    <div className="flex md:hidden">
                        <Notification />
                    </div>

                    {/* User Info - Simplified */}
                    <div className="flex items-center gap-2 pl-2 lg:pl-3 border-l border-slate-200 dark:border-slate-700">
                        {activeCashierShift && (
                            <Link
                                href={route("cashier-shifts.show", activeCashierShift.id)}
                                className="hidden lg:flex items-center gap-2 rounded-lg bg-success-50 px-3 py-2 text-xs font-semibold text-success-700 transition hover:bg-success-100 dark:bg-success-950/40 dark:text-success-300 dark:hover:bg-success-950/60"
                            >
                                <IconWallet size={16} />
                                <span>
                                    {t("cashierShifts.activeShiftLower")} •{" "}
                                    {formatNumber(
                                        activeCashierShift.expected_cash || 0
                                    )}
                                </span>
                            </Link>
                        )}
                        <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                            {auth.user.name}
                        </p>
                    </div>

                    {/* Logout */}
                    <Link
                        href={route("logout")}
                        method="post"
                        as="button"
                        className="hidden lg:flex p-2.5 rounded-lg text-slate-500 hover:text-danger-600 hover:bg-danger-50 dark:hover:bg-danger-950/50 transition-colors min-w-touch min-h-touch items-center justify-center"
                        title={t("common.logout")}
                    >
                        <IconLogout size={20} />
                    </Link>
                </div>
            </header>
            )}

            {!isOnline && (
                <div className="bg-warning-500 text-white text-center text-xs font-medium py-1 px-4">{t("pos.offlineQueued")}</div>
            )}

            {isOnline && pendingSyncCount > 0 && (
                <div className="bg-warning-100 dark:bg-warning-900/40 text-warning-800 dark:text-warning-200 text-center text-xs font-medium py-1 px-4">
                    {t("transactions.pendingSync", { count: pendingSyncCount })}
                </div>
            )}

            {/* Mobile Menu Overlay */}
            {showMobileMenu && (
                <div
                    className="lg:hidden fixed inset-0 z-40 bg-black/50"
                    onClick={() => setShowMobileMenu(false)}
                >
                    <div
                        className="absolute top-16 left-0 right-0 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shadow-lg animate-slide-up"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <nav className="p-4 space-y-2">
                            <Link
                                href={route("dashboard")}
                                className="flex items-center gap-3 px-4 py-3 rounded-xl text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
                            >
                                <IconHome size={20} />
                                <span className="font-medium">{t("common.dashboard")}</span>
                            </Link>
                            <Link
                                href={route("transactions.history")}
                                className="flex items-center gap-3 px-4 py-3 rounded-xl text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
                            >
                                <IconHistory size={20} />
                                <span className="font-medium">
                                    {t("transactions.historyTitle")}
                                </span>
                            </Link>
                            <Link
                                href={route("profile.edit")}
                                className="flex items-center gap-3 px-4 py-3 rounded-xl text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
                            >
                                <IconUser size={20} />
                                <span className="font-medium">{t("common.profile")}</span>
                            </Link>
                            <hr className="border-slate-200 dark:border-slate-700" />
                            <Link
                                href={route("logout")}
                                method="post"
                                as="button"
                                className="flex items-center gap-3 px-4 py-3 rounded-xl text-danger-600 hover:bg-danger-50 dark:hover:bg-danger-950/50 transition-colors w-full"
                            >
                                <IconLogout size={20} />
                                <span className="font-medium">{t("common.keluar")}</span>
                            </Link>
                        </nav>
                    </div>
                </div>
            )}

            {/* Main Content - Full Height */}
            <main className="flex-1 overflow-hidden">
                <Toaster
                    position="top-right"
                    toastOptions={{
                        className: "text-sm",
                        duration: 3000,
                        style: appearance.theme === 'modern'
                            ? {
                                  background: "var(--m-surface-solid)",
                                  color: "var(--m-text)",
                                  border: "1px solid var(--m-border)",
                                  borderRadius: "0.9rem",
                                  fontSize: "0.875rem",
                              }
                            : {
                                  background: darkMode ? "#1e293b" : "#fff",
                                  color: darkMode ? "#f1f5f9" : "#1e293b",
                                  border: `1px solid ${
                                      darkMode ? "#334155" : "#e2e8f0"
                                  }`,
                              },
                    }}
                />
                {children}
            </main>
        </div>
    );
}
