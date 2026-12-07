import { useLayoutEffect, useRef } from "react";
import { usePage } from "@inertiajs/react";
import { IconHeartFilled } from "@tabler/icons-react";
import LinkItem from "./LinkItem";
import LinkItemDropdown from "./LinkItemDropdown";
import Menu from "@/Utils/Menu";
import { resolveActiveHref } from "@/Utils/activeMenu";
import { BrandLogo, BrandMark } from "@/Components/Brand/Logo";
import { useTranslation } from "react-i18next";

let lastSidebarScrollTop = 0;

export default function Sidebar({ sidebarOpen }) {
    const { t } = useTranslation();
    const { appVersion } = usePage().props;
    const { url } = usePage();
    const menuNavigation = Menu();
    const navRef = useRef(null);

    useLayoutEffect(() => {
        if (navRef.current) {
            navRef.current.scrollTop = lastSidebarScrollTop;
        }
    }, []);

    const menuItems = menuNavigation.flatMap((section) =>
        section.details.flatMap((detail) => (detail.subdetails ?? [detail]) as { href?: string }[])
    ) as { href?: string }[];
    const activeHref = resolveActiveHref(menuItems, url);

    return (
        <div
            className={`
                ${sidebarOpen ? "translate-x-0 w-[260px]" : "-translate-x-full w-[260px]"}
                md:translate-x-0 ${sidebarOpen ? "md:w-[260px]" : "md:w-[80px]"}
                fixed md:relative inset-y-0 left-0 z-40
                flex h-screen flex-col overflow-hidden md:sticky md:top-0 md:self-stretch md:shrink-0
                border-r border-slate-200 dark:border-slate-800
                bg-white dark:bg-slate-900
                transition-all duration-300 ease-in-out
            `}
        >
            {/* Logo */}
            <div className="flex items-center justify-center h-16 border-b border-slate-100 dark:border-slate-800">
                {sidebarOpen ? (
                    <BrandLogo height={46} />
                ) : (
                    <BrandMark size={32} />
                )}
            </div>

            {/* Navigation */}
            <nav
                ref={navRef}
                onScroll={(event) => {
                    lastSidebarScrollTop = event.currentTarget.scrollTop;
                }}
                className="dashboard-scrollbar min-h-0 flex-1 overflow-y-auto py-3"
            >
                {menuNavigation.map((section, index) => {
                    const hasPermission = section.details.some(
                        (detail) => detail.permissions === true
                    );
                    if (!hasPermission) return null;

                    return (
                        <div key={index} className="mb-2">
                            {/* Section Title */}
                            {sidebarOpen && (
                                <div className="px-4 py-2">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-600">
                                        {section.title}
                                    </span>
                                </div>
                            )}

                            {/* Menu Items */}
                            <div
                                className={
                                    sidebarOpen
                                        ? ""
                                        : "flex flex-col items-center"
                                }
                            >
                                {section.details.map((detail, idx) => {
                                    if (!detail.permissions) return null;

                                    if ("subdetails" in detail) {
                                        return (
                                            <LinkItemDropdown
                                                key={idx}
                                                title={detail.title}
                                                icon={detail.icon}
                                                data={detail.subdetails}
                                                access={detail.permissions}
                                                sidebarOpen={sidebarOpen}
                                            />
                                        );
                                    }

                                    return (
                                        <LinkItem
                                            key={idx}
                                            title={detail.title}
                                            icon={detail.icon}
                                            href={detail.href}
                                            access={detail.permissions}
                                            sidebarOpen={sidebarOpen}
                                            active={detail.href === activeHref}
                                        />
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </nav>

            {/* Version/Footer */}
            {sidebarOpen && (
                <div className="p-4 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-[10px] text-slate-400 dark:text-slate-600 text-center">
                        Dikasir {appVersion}
                    </p>
                    <p className="mt-1 text-[10px] text-slate-400 dark:text-slate-600 flex items-center justify-center gap-1">
                        <span>{t("common.builtWithLove")}</span>
                        <IconHeartFilled
                            size={10}
                            aria-hidden="true"
                            className="text-danger-500"
                        />
                        <a
                            href="https://aryadwip.com"
                            target="_blank"
                            rel="author noopener noreferrer"
                            className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                        >
                            Arya Dwi Putra
                        </a>
                    </p>
                </div>
            )}
        </div>
    );
}
