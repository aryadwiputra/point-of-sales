// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import AppearanceForm from './AppearanceForm';

const state = vi.hoisted(() => ({
    appearance: { theme: 'modern', mode: 'light', color: 'indigo', font: 'inter' },
    routerPut: vi.fn(),
}));

vi.mock('@inertiajs/react', () => ({
    usePage: () => ({ props: { appearance: state.appearance, errors: {} } }),
    router: { put: state.routerPut },
}));

afterEach(() => {
    cleanup();
    state.routerPut.mockReset();
    vi.unstubAllGlobals();
});

describe('modern appearance form', () => {
    it('shows unsaved status and allows resetting modified choices', () => {
        vi.stubGlobal('route', () => '/dashboard/appearance');
        render(<AppearanceForm />);

        expect(screen.queryByRole('status')).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Emerald' }));
        expect(screen.getByRole('status')).toHaveTextContent('Perubahan belum disimpan.');

        fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
        expect(screen.queryByRole('status')).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Indigo' })).toHaveAttribute('aria-pressed', 'true');
    });

    it('lets a user choose the Cafe Noir palette without losing the existing selection', () => {
        vi.stubGlobal('route', () => '/dashboard/appearance');
        render(<AppearanceForm />);
        expect(screen.getByRole('button', { name: 'Indigo' })).toHaveAttribute('aria-pressed', 'true');
        fireEvent.click(screen.getByRole('button', { name: 'Cafe Noir' }));
        expect(screen.getByRole('button', { name: 'Cafe Noir' })).toHaveAttribute('aria-pressed', 'true');
    });

    it('submits updated preferences and supports restoring classic theme', () => {
        vi.stubGlobal('route', () => '/dashboard/appearance');
        render(<AppearanceForm />);

        fireEvent.click(screen.getByRole('button', { name: 'Kembali ke klasik' }));
        expect(state.routerPut).toHaveBeenCalledWith(
            '/dashboard/appearance',
            expect.objectContaining({ theme: 'classic' }),
            expect.any(Object),
        );
    });
});
