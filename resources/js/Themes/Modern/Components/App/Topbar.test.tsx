// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import Topbar from './Topbar';

const state = vi.hoisted(() => ({
    url: '/dashboard/products/create',
    auth: { user: { name: 'Kasir' }, currentOutlet: { id: 1, code: 'TJH', name: 'Tajurhalang' }, outlets: [{ id: 1, code: 'TJH', name: 'Tajurhalang' }], outletLocked: true },
}));
vi.mock('@inertiajs/react', () => ({
    usePage: () => ({ props: { auth: state.auth }, url: state.url }),
    Link: ({ children, href, ...props }) => <a href={href} {...props}>{children}</a>,
    router: { post: vi.fn() },
}));
vi.mock('@/Utils/Menu', () => ({ default: () => [{ title: 'Master Data', details: [{ title: 'Produk', href: '/dashboard/products', permissions: true }] }] }));
vi.mock('@/Hooks/useTour', () => ({ useTour: () => ({ start: vi.fn(), isActive: false }) }));
vi.mock('./NotificationMenu', () => ({ default: () => <button>Notifications</button> }));
vi.mock('./AccountMenu', () => ({ default: () => <button>Account</button> }));

describe('modern dashboard header', () => {
    it('shows the accessible parent context and a single locked outlet', () => {
        render(<Topbar title="" menuOpen={false} onOpenMenu={vi.fn()} onOpenAppearance={vi.fn()} />);
        expect(screen.getByText('Produk')).toBeInTheDocument();
        expect(screen.getByText('TJH')).toBeInTheDocument();
        expect(screen.getByTitle('Tutup shift aktif untuk mengganti outlet')).toBeInTheDocument();
    });
    it('shows the active child page and links back to its parent', () => {
        render(<Topbar title="Tambah Produk Baru" menuOpen={false} onOpenMenu={vi.fn()} onOpenAppearance={vi.fn()} />);
        expect(screen.getByText('Tambah Produk Baru')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Produk' })).toHaveAttribute('href', '/dashboard/products');
    });
    it('does not call an unrelated page Dashboard when no navigation entry matches', () => {
        state.url = '/dashboard/unknown';
        render(<Topbar title="" menuOpen={false} onOpenMenu={vi.fn()} onOpenAppearance={vi.fn()} />);
        expect(screen.getByText('Ruang kerja')).toBeInTheDocument();
    });
});
