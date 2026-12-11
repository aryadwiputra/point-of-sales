// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import axios from 'axios';
import { renderToString } from 'react-dom/server';
import { ThemeSwitcherProvider, useTheme } from './ThemeSwitcherContext';

function Probe() {
    const { darkMode, mode, themeSwitcher } = useTheme();
    return <button data-mode={mode} onClick={themeSwitcher}>{darkMode ? 'dark' : 'light'}</button>;
}

afterEach(() => {
    cleanup();
    localStorage.clear();
    document.body.className = '';
    delete document.documentElement.dataset.appearanceMode;
    delete document.documentElement.dataset.appearanceAccount;
    vi.restoreAllMocks();
});

it('saves an account toggle and restores the saved mode on a fresh mount', async () => {
    document.documentElement.dataset.appearanceAccount = 'true';
    document.documentElement.dataset.appearanceMode = 'light';
    window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() });
    vi.stubGlobal('route', () => '/dashboard/appearance');
    const patch = vi.spyOn(axios, 'patch').mockResolvedValue({});
    const view = render(<ThemeSwitcherProvider><Probe /></ThemeSwitcherProvider>);
    fireEvent.click(screen.getByRole('button'));
    await waitFor(() => expect(screen.getByRole('button').textContent).toBe('dark'));
    expect(screen.getByRole('button')).toHaveAttribute('data-mode', 'dark');
    expect(patch).toHaveBeenCalledWith('/dashboard/appearance', { mode: 'dark' }, expect.anything());
    view.unmount();
    render(<ThemeSwitcherProvider><Probe /></ThemeSwitcherProvider>);
    expect(screen.getByRole('button').textContent).toBe('dark');
    vi.unstubAllGlobals();
});

it('follows the system when an account selects system mode, even with an old dark setting', () => {
    document.documentElement.dataset.appearanceAccount = 'true';
    document.documentElement.dataset.appearanceMode = 'system';
    localStorage.setItem('darkMode', 'true');
    const media = new EventTarget() as MediaQueryList;
    Object.defineProperty(media, 'matches', { value: false, writable: true });
    window.matchMedia = vi.fn().mockReturnValue(media);
    render(<ThemeSwitcherProvider><Probe /></ThemeSwitcherProvider>);
    expect(screen.getByRole('button').textContent).toBe('light');
    Object.defineProperty(media, 'matches', { value: true });
    act(() => { media.dispatchEvent(new Event('change')); });
    expect(screen.getByRole('button').textContent).toBe('dark');
});

it('uses the account mode from the initial page when rendering on the server', () => {
    const html = renderToString(
        <ThemeSwitcherProvider initialPage={{ auth: { user: { id: 1 } }, appearance: { mode: 'dark' } }}>
            <Probe />
        </ThemeSwitcherProvider>,
    );
    expect(html).toContain('data-mode="dark"');
});
