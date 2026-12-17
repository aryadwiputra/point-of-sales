import { createContext, useContext, useEffect, useState } from 'react';
import axios from 'axios';
import { router } from '@inertiajs/react';
import toast from 'react-hot-toast';
import i18n from '@/i18n';
import { normalizeAppearance, type AppearanceMode } from '@/Themes/appearance';

const ThemeSwitcher = createContext(null);

export function stampAppearance(props: { appearance?: Parameters<typeof normalizeAppearance>[0]; auth?: { user?: unknown } }) {
    const next = normalizeAppearance(props.appearance);
    const element = document.documentElement;
    element.dataset.appearanceAccount = String(!!props.auth?.user);
    element.dataset.appearanceAccountTheme = next.theme;
    element.dataset.appearanceMode = next.mode;
    element.dataset.appearanceColor = next.color;
    element.dataset.appearanceFont = next.font;
    element.dataset.appearanceDensity = next.density;
    element.classList.toggle('modern-theme-tokens', !!props.auth?.user && next.theme === 'modern');
    element.dataset.mMode = next.mode;
    element.dataset.color = next.color;
    element.dataset.font = next.font;
}

function prefersDark() {
    return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-color-scheme: dark)')?.matches;
}

export const ThemeSwitcherProvider = ({ children, initialPage = undefined }) => {
    const root = typeof document === 'undefined' ? undefined : document.documentElement;
    const [account, setAccount] = useState(() => initialPage ? !!initialPage.auth?.user : root?.dataset.appearanceAccount === 'true');
    const appearance = normalizeAppearance(initialPage?.appearance ?? {
        theme: root?.dataset.appearanceAccountTheme as 'classic' | 'modern',
        mode: root?.dataset.appearanceMode as AppearanceMode,
        color: root?.dataset.appearanceColor as 'indigo',
        font: root?.dataset.appearanceFont as 'inter',
    });
    const [mode, setMode] = useState<AppearanceMode>(() => {
        if (account || typeof window === 'undefined') return appearance.mode;
        const stored = localStorage.getItem('darkMode');
        return stored === null ? 'system' : stored === 'true' ? 'dark' : 'light';
    });
    const [systemDark, setSystemDark] = useState(prefersDark);
    const [saving, setSaving] = useState(false);
    const darkMode = mode === 'dark' || (mode === 'system' && systemDark);

    useEffect(() => {
      const sync = (props: { appearance?: Parameters<typeof normalizeAppearance>[0]; auth?: { user?: unknown } }) => {
        const next = normalizeAppearance(props.appearance);
        const signedIn = !!props.auth?.user;
        stampAppearance(props);
        setAccount(signedIn);
        if (signedIn) {
            setMode(next.mode);
        } else {
            const stored = localStorage.getItem('darkMode');
            setMode(stored === null ? 'system' : stored === 'true' ? 'dark' : 'light');
        }
      };
      const beforeUpdate = router.on('beforeUpdate', (event) => sync(event.detail.page.props));
      const navigate = router.on('navigate', (event) => sync(event.detail.page.props));
      return () => { beforeUpdate(); navigate(); };
    }, []);

    useEffect(() => {
        const media = window.matchMedia?.('(prefers-color-scheme: dark)');
        if (!media) return;
        const onChange = () => setSystemDark(media.matches);
        media.addEventListener('change', onChange);
        return () => media.removeEventListener('change', onChange);
    }, []);

    useEffect(() => {
        document.body.classList.toggle('dark', darkMode);
        document.body.classList.toggle('light', !darkMode);
    }, [darkMode]);

    const themeSwitcher = async () => {
        if (saving) return;
        const nextMode = darkMode ? 'light' : 'dark';
        if (!account) {
            localStorage.setItem('darkMode', String(nextMode === 'dark'));
            setMode(nextMode);
            return;
        }
        setSaving(true);
        try {
            await axios.patch(route('appearance.mode'), { mode: nextMode }, {
                headers: { Accept: 'application/json' },
            });
            root.dataset.appearanceMode = nextMode;
            root.dataset.mMode = nextMode;
            setMode(nextMode);
        } catch {
            toast.error(i18n.t('appearance.saveError'));
        } finally {
            setSaving(false);
        }
    };

    return <ThemeSwitcher.Provider value={{ darkMode, mode, themeSwitcher }}>{children}</ThemeSwitcher.Provider>;
};

export const useTheme = () => useContext(ThemeSwitcher);
