import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { usePage } from '@inertiajs/react';
import { Toaster } from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import '@/Themes/Modern/styles/modern.css';
import '@/Themes/Modern/styles/legacy.css';
import type { Appearance } from '@/Themes/appearance';
import { pathOf } from '@/Utils/activeMenu';
import { normalizeAppearance } from '@/Themes/appearance';
import { useTheme } from '@/Context/ThemeSwitcherContext';
import SidebarNav from '@/Themes/Modern/Components/App/SidebarNav';
import Topbar from '@/Themes/Modern/Components/App/Topbar';
import MobileDrawer from '@/Themes/Modern/Components/App/MobileDrawer';
import AppearanceDialog from '@/Themes/Modern/Components/App/AppearanceDialog';

type PageProps = {
    appearance?: Appearance;
    auth?: { super?: boolean };
    security?: { warnings?: { key: string; message: string }[] };
};

export default function DashboardLayout({ children }: { children: ReactNode }) {
    const { t } = useTranslation();
    const currentPage = usePage();
    const page = currentPage.props as unknown as PageProps;
    const appearance = normalizeAppearance(page.appearance);
    const theme = useTheme();
    const activeMode = theme?.mode ?? appearance.mode;
    const { auth, security } = page;
    const [menuOpen, setMenuOpen] = useState(false);
    const [appearanceOpen, setAppearanceOpen] = useState(false);
    const [pageTitle, setPageTitle] = useState<{ url: string; title: string } | null>(null);
    const mainRef = useRef<HTMLElement>(null);
    const pagePath = pathOf(currentPage.url);
    const isFormPage = /\/(?:create|edit)$/.test(pagePath);

    useEffect(() => {
        const main = mainRef.current;
        if (!main) return;

        const updateTitle = () => {
            const title = main.querySelector('h1')?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
            setPageTitle((previous) => previous?.url === pagePath && previous.title === title
                ? previous
                : { url: pagePath, title });
        };
        updateTitle();
        const observer = new MutationObserver(updateTitle);
        observer.observe(main, { childList: true, characterData: true, subtree: true });
        return () => observer.disconnect();
    }, [pagePath]);

    const securityWarnings: { key: string; message: string }[] = security?.warnings ?? [];
    const showSecurityWarnings = auth?.super === true && securityWarnings.length > 0;

    return (
        <div
            className="modern-theme"
            data-m-mode={activeMode}
            data-color={appearance.color}
            data-font={appearance.font}
            data-density={appearance.density}
        >
            <div className="flex min-h-screen w-full">
                <aside className="relative z-40 hidden w-[4.75rem] shrink-0 py-2 pl-2 lg:block">
                    <div className="modern-sidebar group/sidebar sticky top-2 h-[calc(100vh-1rem)] w-[4.25rem] overflow-hidden rounded-[2rem] border border-[var(--m-border)] bg-[var(--m-surface-solid)] shadow-[var(--m-shadow-soft)] transition-[width] duration-200 ease-out hover:w-[19rem] motion-reduce:transition-none">
                        <SidebarNav collapsible />
                    </div>
                </aside>

                <div className="flex min-w-0 flex-1 flex-col">
                    <Topbar onOpenMenu={() => setMenuOpen(true)} onOpenAppearance={() => setAppearanceOpen(true)} title={pageTitle?.url === pagePath ? pageTitle.title : ''} menuOpen={menuOpen} />

                    <main ref={mainRef} className="min-w-0 flex-1 px-4 pb-16 pt-5 lg:px-6">
                        {showSecurityWarnings && (
                            <div className="mb-5 rounded-2xl border border-[var(--m-warning-soft)] bg-[var(--m-warning-soft)] px-4 py-3 text-[var(--m-warning)]">
                                <p className="text-sm font-semibold">{t('common.securityWarningTitle')}</p>
                                <ul className="mt-1.5 space-y-1 text-xs">
                                    {securityWarnings.map((warning) => (
                                        <li key={warning.key}>- {warning.message}</li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        <Toaster
                            position="top-right"
                            toastOptions={{
                                duration: 3000,
                                style: {
                                    background: 'var(--m-surface-solid)',
                                    color: 'var(--m-text)',
                                    border: '1px solid var(--m-border)',
                                    borderRadius: '0.9rem',
                                    fontSize: '0.875rem',
                                },
                            }}
                        />

                        <div className={isFormPage ? "w-full max-w-[80rem]" : undefined}>{children}</div>
                    </main>
                </div>
            </div>

            <MobileDrawer open={menuOpen} onClose={() => setMenuOpen(false)} />
            <AppearanceDialog open={appearanceOpen} onClose={() => setAppearanceOpen(false)} />
        </div>
    );
}
