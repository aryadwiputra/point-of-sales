// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import Index from './Index';

const state = vi.hoisted(() => ({ url: '/dashboard/products?search=kopi', get: vi.fn() }));
vi.mock('@inertiajs/react', () => ({
    Head: () => null,
    Link: ({ children, href, ...props }) => <a href={href} {...props}>{children}</a>,
    usePage: () => ({ url: state.url, props: {} }),
    router: { get: state.get, post: vi.fn(), delete: vi.fn() },
}));
vi.mock('@/Utils/authorization', () => ({ useAuthorization: () => ({ can: () => true }) }));
vi.mock('@/Components/Barcode/BarcodePrintModal', () => ({ default: () => null }));
vi.mock('@/Themes/Modern/Layouts/DashboardLayout', () => ({ default: ({ children }) => <>{children}</> }));

afterEach(() => { cleanup(); state.get.mockReset(); vi.unstubAllGlobals(); });

const emptyProducts = { data: [], links: [], current_page: 1, last_page: 1, per_page: 10, total: 0 };

describe('modern product search', () => {
    it('keeps the search visible and explains an empty filtered result', () => {
        vi.stubGlobal('route', () => '/dashboard/products');
        render(<Index products={emptyProducts} />);
        expect(screen.getByRole('searchbox', { name: 'Cari produk' })).toHaveValue('kopi');
        expect(screen.getByText('Produk tidak ditemukan')).toBeInTheDocument();
        expect(screen.getByText('Tidak ada produk yang cocok dengan “kopi”.')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Bersihkan pencarian' })).toHaveAttribute('href', '/dashboard/products');
    });

    it('submits the entered search to the product list', () => {
        vi.stubGlobal('route', () => '/dashboard/products');
        render(<Index products={emptyProducts} />);
        fireEvent.change(screen.getByRole('searchbox', { name: 'Cari produk' }), { target: { value: 'teh' } });
        fireEvent.click(screen.getByRole('button', { name: 'Cari' }));
        expect(state.get).toHaveBeenCalledWith('/dashboard/products', { search: 'teh' });
    });
});
