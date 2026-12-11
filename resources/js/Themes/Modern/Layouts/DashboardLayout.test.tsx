// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import DashboardLayout from './DashboardLayout';

const state = vi.hoisted(() => ({ url: '/dashboard/products/create' }));
vi.mock('@inertiajs/react', () => ({ usePage: () => ({ url: state.url, props: {} }) }));
vi.mock('@/Context/ThemeSwitcherContext', () => ({ useTheme: () => null }));
vi.mock('@/Themes/Modern/Components/App/SidebarNav', () => ({ default: () => null }));
vi.mock('@/Themes/Modern/Components/App/Topbar', () => ({ default: ({ title }) => <div data-testid="topbar-title">{title}</div> }));
vi.mock('@/Themes/Modern/Components/App/MobileDrawer', () => ({ default: () => null }));
vi.mock('@/Themes/Modern/Components/App/AppearanceDialog', () => ({ default: () => null }));
vi.mock('react-hot-toast', () => ({ Toaster: () => null }));

describe('modern dashboard shell', () => {
    it('keeps the topbar in sync with the current page heading after navigation', () => {
        const { rerender } = render(<DashboardLayout><h1>Tambah Produk Baru</h1></DashboardLayout>);
        expect(screen.getByTestId('topbar-title')).toHaveTextContent('Tambah Produk Baru');

        state.url = '/dashboard/products';
        rerender(<DashboardLayout><h1>Produk</h1></DashboardLayout>);
        expect(screen.getByTestId('topbar-title')).toHaveTextContent('Produk');
    });
});
