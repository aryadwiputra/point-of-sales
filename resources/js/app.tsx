import './bootstrap';
import '../css/app.css';
import i18n from './i18n';

import { createInertiaApp, router } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import type { ResolvedComponent } from '@inertiajs/react';
import { stampAppearance, ThemeSwitcherProvider } from './Context/ThemeSwitcherContext';
import { OnlineStatusProvider } from './Context/OnlineStatusContext';

const appName = 'Dikasir';

const pages = import.meta.glob(['./Pages/**/*.tsx', './Themes/Modern/Pages/**/*.tsx']);

function resolveLocale(page) {
    const locale = page?.props?.seo?.locale ?? page?.props?.locale?.current ?? 'id';

    return ['id', 'en'].includes(locale) ? locale : 'id';
}

function applyLocale(page) {
    const locale = resolveLocale(page);
    document.documentElement.lang = locale;

    if (i18n.language !== locale) {
        i18n.changeLanguage(locale);
    }
}

router.on('navigate', (event) => {
    applyLocale(event.detail.page);
    stampAppearance(event.detail.page.props);
});

router.on('beforeUpdate', (event) => stampAppearance(event.detail.page.props));

// Inertia v3 hanya emit `navigate` pada full page load; in-page visit
// (form, tombol toggle) melewati hook ini, sehingga language switch yang
// mengubah cookie/locale perlu di-sync ulang di sini.
router.on('finish', (event) => {
    const page = event.detail.visit?.component
        ? { props: event.detail.visit.pageProps }
        : null;

    if (page) {
        applyLocale(page);
    }
});

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js');
    });
}

// Laporkan error klien ke server: kegagalan yang terjadi sebelum request
// dikirim (mis. exception React/Ziggy) tidak akan terlihat di access log.
function reportClientError(payload) {
    try {
        fetch('/client-errors', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({
                ...payload,
                url: window.location.href,
                userAgent: navigator.userAgent,
            }),
            keepalive: true,
        }).catch(() => {});
    } catch (_error) {
        // diamkan: jangan sampai pelaporan error memicu error baru
    }
}

(function installClientErrorReporting() {
    let sent = 0;
    const seen = new Set();
    const canSend = (message) => {
        if (sent >= 5 || seen.has(message)) return false;
        seen.add(message);
        sent += 1;
        return true;
    };

    window.addEventListener('error', (event) => {
        const message = String(event?.message || 'Unknown error');
        if (!canSend(message)) return;
        reportClientError({
            message: message.slice(0, 500),
            source: event?.filename || null,
            line: Number.isFinite(event?.lineno) ? event.lineno : null,
            column: Number.isFinite(event?.colno) ? event.colno : null,
            stack: event?.error?.stack || null,
            context: 'window.error',
        });
    });

    window.addEventListener('unhandledrejection', (event) => {
        const reason = event?.reason;
        const message = String(reason?.message || reason || 'Unhandled rejection');
        if (!canSend(message)) return;
        reportClientError({
            message: message.slice(0, 500),
            stack: reason?.stack || null,
            context: 'unhandledrejection',
        });
    });
})();

createInertiaApp({
    title: (title) => {
        if (!title) return '';
        return title.includes(appName) ? title : `${title} - ${appName}`;
    },
    resolve: (name) =>
        resolvePageComponent(
            `${name.startsWith('Themes/Modern/Pages/') ? './' : './Pages/'}${name}.tsx`,
            pages as Record<string, () => Promise<ResolvedComponent>>,
        ),
    withApp: (app, { page }) => (
        <ThemeSwitcherProvider initialPage={page.props}>
            <OnlineStatusProvider>
                {app}
            </OnlineStatusProvider>
        </ThemeSwitcherProvider>
    ),
    progress: {
        color: '#4B5563',
    },
});
