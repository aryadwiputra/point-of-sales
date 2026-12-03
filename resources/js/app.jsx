import './bootstrap';
import '../css/app.css';
import i18n from './i18n';

import { createRoot } from 'react-dom/client';
import { createInertiaApp, router } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { ThemeSwitcherProvider } from './Context/ThemeSwitcherContext';
import { OnlineStatusProvider } from './Context/OnlineStatusContext';

const appName = 'Dikasir';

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
});

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js');
    });
}

createInertiaApp({
    title: (title) => {
        if (!title) return '';
        return title.includes(appName) ? title : `${title} - ${appName}`;
    },
    resolve: (name) => resolvePageComponent(`./Pages/${name}.jsx`, import.meta.glob('./Pages/**/*.jsx')),
    setup({ el, App, props }) {
        applyLocale(props.initialPage);
        const root = createRoot(el);

        root.render(
            <ThemeSwitcherProvider>
                <OnlineStatusProvider>
                    <App {...props} />
                </OnlineStatusProvider>
            </ThemeSwitcherProvider>
        );
    },
    progress: {
        color: '#4B5563',
    },
});
