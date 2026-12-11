// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import Pagination from './Pagination';

const routerGet = vi.hoisted(() => vi.fn());

vi.mock('@inertiajs/react', () => ({
    Link: ({ children, href, preserveScroll: _preserveScroll, ...props }) => (
        <a href={href} {...props}>
            {children}
        </a>
    ),
    router: { get: routerGet },
}));

afterEach(() => {
    cleanup();
    routerGet.mockReset();
});

describe('modern pagination', () => {
    const links = [
        { url: null, label: '&laquo; Previous', active: false },
        { url: '/dashboard/products?page=1', label: '1', active: true },
        { url: '/dashboard/products?page=2', label: '2', active: false },
        { url: null, label: '...', active: false },
        { url: '/dashboard/products?page=5', label: '5', active: false },
        { url: '/dashboard/products?page=2', label: 'Next &raquo;', active: false },
    ];

    it('renders page summary, current page marker, and ellipsis', () => {
        render(<Pagination links={links} />);

        expect(
            screen.getByText((_, element) => element?.tagName === 'P' && /Halaman 1 dari 5/.test(element.textContent ?? '')),
        ).toBeInTheDocument();
        expect(screen.getByRole('link', { name: '1' })).toHaveAttribute('aria-current', 'page');
        expect(screen.getByRole('link', { name: 'Halaman berikutnya' })).toHaveAttribute(
            'href',
            '/dashboard/products?page=2',
        );
    });

    it('updates per_page query and drops stale page number', () => {
        window.history.replaceState({}, '', '/dashboard/products?search=kopi&page=3');
        render(<Pagination links={links} />);

        fireEvent.click(screen.getByLabelText('Jumlah data per halaman'));
        fireEvent.click(screen.getByRole('option', { name: '25' }));

        expect(routerGet).toHaveBeenCalledWith(
            '/dashboard/products?search=kopi&per_page=25',
            {},
            { preserveState: true, preserveScroll: true },
        );
    });

    it('keeps the page-size control available on one page and reflects updated server data', () => {
        const onePage = links.slice(0, 3);
        const { rerender } = render(<Pagination links={onePage} perPage={50} />);

        expect(screen.getByLabelText('Jumlah data per halaman')).toHaveTextContent('50');
        rerender(<Pagination links={links} perPage={10} />);
        expect(screen.getByLabelText('Jumlah data per halaman')).toHaveTextContent('10');
    });
});
