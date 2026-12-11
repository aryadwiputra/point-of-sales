import { useEffect, useState } from "react";
import { Link, usePage } from "@inertiajs/react";
import {
    IconMenu2,
    IconMoon,
    IconSun,
    IconQuestionMark,
    IconPalette,
} from "@tabler/icons-react";
import AuthDropdown from "./AuthDropdown";
import LanguageSwitcher from "./LanguageSwitcher";
import OutletSwitcher from "./OutletSwitcher";
import Menu from "@/Utils/Menu";
import Notification from "./Notification";
import { useTour } from "@/Hooks/useTour";
import i18n from "@/i18n";
import { BrandLogo } from "@/Components/Brand/Logo";
import { IconButton, buttonStyles } from "@/Components/UI/Button";
import { useTranslation } from "react-i18next";

export default function Navbar({ toggleSidebar, themeSwitcher, darkMode }) {
    const { t } = useTranslation();
    const { auth } = usePage().props;
    const { start: startTour, isActive: tourActive } = useTour("dashboard");
    const menuNavigation = Menu();

    // Get current page title
    const links = menuNavigation.flatMap((item) => item.details) as ({ title: string; active?: boolean; subdetails?: { title: string; active?: boolean }[] } & Record<string, unknown>)[];
    const sublinks = links
        .filter((item) => "subdetails" in item)
        .flatMap((item) => item.subdetails);

    const getCurrentTitle = () => {
        for (const link of links) {
            if ("subdetails" in link) {
                const activeSublink = sublinks.find((s) => s.active);
                if (activeSublink) return activeSublink.title;
            } else if (link.active) {
                return link.title;
            }
        }
        return t("common.dashboard");
    };

    const [isMobile, setIsMobile] = useState(false);

    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth <= 768);
        window.addEventListener("resize", handleResize);
        handleResize();
        return () => window.removeEventListener("resize", handleResize);
    }, []);

    return (
        <header
            className="sticky top-0 z-30 h-16 flex items-center justify-between px-4 md:px-6
            bg-white dark:bg-slate-900
            border-b border-slate-200 dark:border-slate-800
            transition-colors duration-200"
        >
            {/* Left Section */}
            <div className="flex items-center gap-4">
                {/* Sidebar Toggle */}
                <IconButton
                    type="button"
                    variant="ghost"
                    label={t("common.a11y.toggleSidebar")}
                    onClick={toggleSidebar}
                    className="flex p-2 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors"
                    title={t("common.a11y.toggleSidebar")}
                >
                    <IconMenu2 size={20} strokeWidth={1.5} />
                </IconButton>

                {/* Mobile Logo */}
                <div className="md:hidden flex items-center">
                    <BrandLogo height={40} />
                </div>

                {/* Current Page Title */}
                <div className="hidden md:flex items-center">
                    <div className="w-px h-6 bg-slate-200 dark:bg-slate-700 mr-4" />
                    <h1 className="text-base font-semibold text-slate-800 dark:text-slate-200">
                        {getCurrentTitle()}
                    </h1>
                </div>
            </div>

            {/* Right Section */}
            <div className="flex items-center gap-2">
                <OutletSwitcher outlet={auth?.currentOutlet} outlets={auth?.outlets} locked={auth?.outletLocked} />
                {/* Tour Guide */}
                <IconButton
                    type="button"
                    variant="ghost"
                    label={i18n.t("tour.button")}
                    onClick={startTour}
                    disabled={tourActive}
                    className="p-2.5 rounded-xl text-slate-500 hover:text-slate-700 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
                    title={i18n.t("tour.button")}
                >
                    <IconQuestionMark size={20} strokeWidth={1.5} />
                </IconButton>

                {/* Language Switcher */}
                <LanguageSwitcher />

                {/* Appearance settings */}
                <Link
                    href={route("appearance.edit")}
                    aria-label={t("appearance.open")}
                    title={t("appearance.open")}
                    className={buttonStyles({
                        variant: "ghost",
                        iconOnly: true,
                        className:
                            "p-2.5 text-slate-500 hover:text-slate-700 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800",
                    })}
                >
                    <IconPalette size={20} strokeWidth={1.5} />
                </Link>

                {/* Theme Toggle */}
                <IconButton
                    type="button"
                    variant="ghost"
                    label={darkMode ? t("common.lightMode") : t("common.darkMode")}
                    onClick={themeSwitcher}
                    className="p-2.5 rounded-xl text-slate-500 hover:text-slate-700 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors"
                    title={darkMode ? t("common.lightMode") : t("common.darkMode")}
                >
                    {darkMode ? (
                        <IconSun
                            size={20}
                            strokeWidth={1.5}
                            className="text-warning-500"
                        />
                    ) : (
                        <IconMoon size={20} strokeWidth={1.5} />
                    )}
                </IconButton>

                {/* Notifications */}
                <Notification />

                {/* Divider */}
                <div className="w-px h-8 bg-slate-200 dark:bg-slate-700 mx-1" />

                {/* User Dropdown */}
                <AuthDropdown auth={auth} isMobile={isMobile} />
            </div>
        </header>
    );
}
