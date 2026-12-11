import { describe, expect, it } from 'vitest';
import { resolveMenuContext } from './activeMenu';

const sections = [
    { title: 'Master Data', details: [
        { title: 'Produk', href: '/dashboard/products', permissions: true },
        { title: 'Rahasia', href: '/dashboard/hidden', permissions: false },
    ] },
    { title: 'Pengaturan', details: [{ title: 'Akun', permissions: true, subdetails: [
        { title: 'Profil', href: '/dashboard/profile', permissions: true },
    ] }] },
];

describe('header navigation context', () => {
    it('uses the deepest accessible menu item for a detail or creation page', () => {
        expect(resolveMenuContext(sections, '/dashboard/products/create')).toEqual({ section: 'Master Data', title: 'Produk', href: '/dashboard/products' });
    });
    it('finds nested menu items and does not expose inaccessible destinations', () => {
        expect(resolveMenuContext(sections, '/dashboard/profile')).toEqual({ section: 'Pengaturan', title: 'Profil', href: '/dashboard/profile' });
        expect(resolveMenuContext(sections, '/dashboard/hidden')).toBeNull();
        expect(resolveMenuContext(sections, '/dashboard/unlisted')).toBeNull();
    });
});
