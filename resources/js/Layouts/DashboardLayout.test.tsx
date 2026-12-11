// @vitest-environment jsdom
import { expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import DashboardLayout from './DashboardLayout';

const state = vi.hoisted(() => ({ appearance: { theme: 'modern', mode: 'light', color: 'indigo', font: 'inter' } }));
vi.mock('@inertiajs/react', () => ({ usePage: () => ({ props: { appearance: state.appearance }, url: '/' }) }));
vi.mock('@/Themes/Modern/Layouts/DashboardLayout', () => ({ default: ({ children }) => <section data-testid="modern-shell">{children}</section> }));
vi.mock('@/Components/App/Sidebar', () => ({ default: () => null }));
vi.mock('@/Components/App/Navbar', () => ({ default: () => null }));
vi.mock('@/Context/ThemeSwitcherContext', () => ({ useTheme: () => ({ darkMode: false, themeSwitcher: vi.fn() }) }));

it('renders the modern shell for ordinary dashboard pages when the account selects modern', () => {
    state.appearance.theme = 'modern';
    render(<DashboardLayout><p>Customer list</p></DashboardLayout>);
    expect(screen.getByTestId('modern-shell')).toHaveTextContent('Customer list');
});

it('retains the classic shell when the account selects classic', () => {
    state.appearance.theme = 'classic';
    render(<DashboardLayout><p>Customer list</p></DashboardLayout>);
    expect(screen.queryByTestId('modern-shell')).not.toBeInTheDocument();
    expect(screen.getByText('Customer list')).toBeInTheDocument();
});
