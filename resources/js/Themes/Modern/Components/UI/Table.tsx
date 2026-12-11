import type { ReactNode, TableHTMLAttributes, ThHTMLAttributes, TdHTMLAttributes, HTMLAttributes } from 'react';
import { cn } from '@/Components/UI/cn';

function Table({ children, className, ...props }: TableHTMLAttributes<HTMLTableElement>) {
    return (
        <div className="m-scroll overflow-x-auto">
            <table {...props} className={cn('w-full border-collapse text-left text-sm', className)}>
                {children}
            </table>
        </div>
    );
}

function Thead({ children, className }: { children: ReactNode; className?: string }) {
    return (
        <thead className={cn('border-b border-[var(--m-border)] text-xs uppercase tracking-wide text-[var(--m-muted)]', className)}>
            {children}
        </thead>
    );
}

function Tbody({ children, className }: { children: ReactNode; className?: string }) {
    return <tbody className={cn('divide-y divide-[var(--m-border)]', className)}>{children}</tbody>;
}

function Tr({ children, className, ...props }: HTMLAttributes<HTMLTableRowElement>) {
    return (
        <tr {...props} className={cn('transition-colors hover:bg-[var(--m-surface-muted)]', className)}>
            {children}
        </tr>
    );
}

function Th({ children, className, ...props }: ThHTMLAttributes<HTMLTableCellElement>) {
    return (
        <th {...props} className={cn('px-4 py-3 font-semibold', className)}>
            {children}
        </th>
    );
}

function Td({ children, className, ...props }: TdHTMLAttributes<HTMLTableCellElement>) {
    return (
        <td {...props} className={cn('px-4 py-3 align-middle text-[var(--m-text)]', className)}>
            {children}
        </td>
    );
}

Table.Thead = Thead;
Table.Tbody = Tbody;
Table.Tr = Tr;
Table.Th = Th;
Table.Td = Td;

export default Table;
