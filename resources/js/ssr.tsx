import ReactDOMServer from 'react-dom/server';
import { createInertiaApp } from '@inertiajs/react';
import createServer from '@inertiajs/react/server';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import type { ResolvedComponent } from '@inertiajs/react';
import i18n from './i18n';
import { ThemeSwitcherProvider } from './Context/ThemeSwitcherContext';
import { OnlineStatusProvider } from './Context/OnlineStatusContext';

const appName = 'Dikasir';
const pages = import.meta.glob(['./Pages/**/*.tsx', './Themes/Modern/Pages/**/*.tsx']);

function resolveLocale(page) {
    const locale = page?.props?.seo?.locale ?? page?.props?.locale?.current ?? 'id';

    return ['id', 'en'].includes(locale) ? locale : 'id';
}

createServer(async (page) => {
    const locale = resolveLocale(page);
    await i18n.changeLanguage(locale);

    return createInertiaApp({
        page,
        render: ReactDOMServer.renderToString,
        title: (title) => {
            if (!title) return '';
            return title.includes(appName) ? title : `${title} - ${appName}`;
        },
        resolve: (name) =>
        resolvePageComponent(
            `${name.startsWith('Themes/Modern/Pages/') ? './' : './Pages/'}${name}.tsx`,
            pages as Record<string, () => Promise<ResolvedComponent>>,
        ),
        setup: ({ App, props }) => (
            <ThemeSwitcherProvider initialPage={page.props}>
                <OnlineStatusProvider>
                    <App {...props} />
                </OnlineStatusProvider>
            </ThemeSwitcherProvider>
        ),
    });
});
