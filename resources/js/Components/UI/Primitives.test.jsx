import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import Card from './Card';
import Combobox from './Combobox';
import Drawer from './Drawer';
import EmptyState from './EmptyState';
import PageHeader from './PageHeader';
import PromptDialog from './PromptDialog';
import Repeater from './Repeater';
import SearchInput from './SearchInput';
import StatCard from './StatCard';
import Switch from './Switch';
import Table from './Table';

describe('UI foundation', () => {
    it('clears a search input', () => {
        const onChange = vi.fn();

        render(<SearchInput value="budi" onChange={onChange} label="Cari pelanggan" />);

        expect(screen.getByRole('searchbox', { name: 'Cari pelanggan' })).toHaveValue('budi');
        fireEvent.click(screen.getByRole('button', { name: 'Bersihkan pencarian' }));
        expect(onChange).toHaveBeenCalledWith({ target: { value: '' } });
    });

    it('toggles a switch', () => {
        const onChange = vi.fn();

        render(<Switch checked={false} onChange={onChange} label="Aktif" />);

        fireEvent.click(screen.getByRole('switch', { name: 'Aktif' }));
        expect(onChange).toHaveBeenCalledOnce();
    });

    it('renders a titled drawer', () => {
        render(
            <Drawer open onClose={vi.fn()} title="Detail Bill">
                <p>Isi drawer</p>
            </Drawer>,
        );

        expect(screen.getByRole('dialog')).toBeInTheDocument();
        expect(screen.getByText('Detail Bill')).toBeInTheDocument();
    });

    it('submits a prompt value', () => {
        const onSubmit = vi.fn();

        render(
            <PromptDialog
                open
                onClose={vi.fn()}
                onSubmit={onSubmit}
                title="Alasan void"
                label="Alasan"
            />,
        );

        fireEvent.change(screen.getByLabelText('Alasan'), { target: { value: 'Salah input' } });
        fireEvent.click(screen.getByRole('button', { name: 'Simpan' }));
        expect(onSubmit).toHaveBeenCalledWith('Salah input');
    });

    it('selects a combobox option', () => {
        const onChange = vi.fn();
        const options = [
            { id: 1, label: 'Budi' },
            { id: 2, label: 'Sari' },
        ];

        render(<Combobox label="Pelanggan" options={options} onChange={onChange} />);

        fireEvent.click(screen.getByRole('button', { name: 'Buka pilihan' }));
        fireEvent.mouseDown(screen.getByRole('option', { name: 'Budi' }));
        expect(onChange).toHaveBeenCalledWith(options[0]);
    });

    it('renders table headings and cells', () => {
        render(
            <Table>
                <Table.Thead>
                    <Table.Tr>
                        <Table.Th>Nama</Table.Th>
                    </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                    <Table.Tr>
                        <Table.Td>Budi</Table.Td>
                    </Table.Tr>
                </Table.Tbody>
            </Table>,
        );

        expect(screen.getByRole('columnheader', { name: 'Nama' })).toBeInTheDocument();
        expect(screen.getByRole('cell', { name: 'Budi' })).toBeInTheDocument();
    });

    it('adds and removes repeater rows', () => {
        const onAdd = vi.fn();
        const onRemove = vi.fn();

        render(
            <Repeater
                label="Item"
                items={[{ id: 1 }, { id: 2 }]}
                getKey={(item) => item.id}
                onAdd={onAdd}
                onRemove={onRemove}
                renderItem={(item) => <span>Baris {item.id}</span>}
            />,
        );

        fireEvent.click(screen.getByRole('button', { name: 'Tambah' }));
        fireEvent.click(screen.getByRole('button', { name: 'Hapus Item 1' }));
        expect(onAdd).toHaveBeenCalledOnce();
        expect(onRemove).toHaveBeenCalledWith(0);
    });

    it('renders page header, stat card, and empty state', () => {
        render(
            <>
                <PageHeader title="Produk" description="Kelola produk" />
                <StatCard title="Penjualan" value="Rp 10.000" subtitle="Hari ini" />
                <EmptyState title="Belum ada produk" description="Tambah produk pertama." />
                <Card title="Ringkasan">
                    <p>Isi kartu</p>
                </Card>
            </>,
        );

        expect(screen.getByRole('heading', { name: 'Produk' })).toBeInTheDocument();
        expect(screen.getByText('Rp 10.000')).toBeInTheDocument();
        expect(screen.getByText('Belum ada produk')).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Ringkasan' })).toBeInTheDocument();
    });
});