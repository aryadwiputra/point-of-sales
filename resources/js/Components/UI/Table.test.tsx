import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Table from './Table';

describe('Table', () => {
    it('renders the card header, action, and table rows', () => {
        render(
            <>
                <Table.Card title="Daftar Hutang" description="Hutang supplier" actions={<button>Filter</button>}>
                    <Table>
                        <Table.Thead>
                            <Table.Tr>
                                <Table.Th>Dokumen</Table.Th>
                                <Table.Th align="right">Total</Table.Th>
                            </Table.Tr>
                        </Table.Thead>
                        <Table.Tbody>
                            <Table.Tr>
                                <Table.Td>INV-001</Table.Td>
                                <Table.Td align="right">10.000</Table.Td>
                            </Table.Tr>
                        </Table.Tbody>
                    </Table>
                </Table.Card>
            </>,
        );

        expect(screen.getByText('Daftar Hutang')).toBeInTheDocument();
        expect(screen.getByText('Hutang supplier')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Filter' })).toBeInTheDocument();
        expect(screen.getByText('Daftar Hutang').closest('div.rounded-2xl')).toHaveClass(
            'border',
            'shadow-sm',
            'overflow-hidden',
        );
        expect(screen.getByText('Daftar Hutang').closest('div.border-b')).toHaveClass(
            'px-5',
            'py-4',
        );
        expect(screen.getByRole('table').parentElement).toHaveClass('overflow-x-auto');
        expect(screen.getByRole('table').parentElement).not.toHaveClass('border');
        expect(screen.getByRole('columnheader', { name: 'Dokumen' })).toHaveClass('h-12', 'text-left');
        expect(screen.getByRole('columnheader', { name: 'Total' })).toHaveClass('text-right');
        expect(screen.getByRole('cell', { name: '10.000' })).toHaveClass('py-3.5', 'text-right');
    });

    it('renders an empty row with the message', () => {
        render(
            <Table>
                <Table.Tbody>
                    <Table.Empty colSpan={2} message="Tidak ada data." />
                </Table.Tbody>
            </Table>,
        );

        expect(screen.getByText('Tidak ada data.')).toBeInTheDocument();
        expect(screen.getByRole('cell')).toHaveAttribute('colspan', '2');
    });
});