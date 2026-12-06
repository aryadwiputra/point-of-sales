import type { ReactNode } from 'react';
import { cn } from './cn';

type ClassNameProps = { className?: string };
type CellAlign = 'left' | 'center' | 'right';

function Card({ icon, title, description, actions, className, children }: { icon?: ReactNode; title?: ReactNode; description?: ReactNode; actions?: ReactNode; className?: string; children?: ReactNode }) {
    return (
        <div
            className={cn(
                'overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900',
                className
            )}
        >
            {(title || description || actions) && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
                    <div className="min-w-0">
                        <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                            {icon}
                            {title}
                        </div>
                        {description ? (
                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{description}</p>
                        ) : null}
                    </div>
                    {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
                </div>
            )}
            {children}
        </div>
    );
}

function Root({ className, children }: ClassNameProps & { children?: ReactNode }) {
    return (
        <div className="w-full overflow-x-auto">
            <table className={cn('w-full border-collapse text-sm', className)}>{children}</table>
        </div>
    );
}

function Thead({ className, children }: ClassNameProps & { children?: ReactNode }) {
    return (
        <thead className={cn('border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/50', className)}>{children}</thead>
    );
}

function Tbody({ className, children }: ClassNameProps & { children?: ReactNode }) {
    return (
        <tbody className={cn('divide-y divide-slate-200 bg-white dark:divide-slate-800 dark:bg-slate-900', className)}>{children}</tbody>
    );
}

function Tr({ className, children, ...props }: ClassNameProps & { children?: ReactNode } & Record<string, unknown>) {
    return (
        <tr className={cn('transition hover:bg-slate-50 dark:hover:bg-slate-800/50', className)} {...props}>
            {children}
        </tr>
    );
}

function Th({ align = 'left', className, children, ...props }: { align?: CellAlign; className?: string; children?: ReactNode } & Record<string, unknown>) {
    const alignment = { left: 'text-left', center: 'text-center', right: 'text-right' }[align];
    return (
        <th
            scope="col"
            className={cn(
                'h-12 px-4 align-middle font-medium text-slate-600 dark:text-slate-300',
                alignment,
                className
            )}
            {...props}
        >
            {children}
        </th>
    );
}

function Td({ align = 'left', className, children, ...props }: { align?: CellAlign; className?: string; children?: ReactNode } & Record<string, unknown>) {
    const alignment = { left: 'text-left', center: 'text-center', right: 'text-right' }[align];
    return (
        <td
            className={cn(
                'whitespace-nowrap px-4 py-3.5 align-middle text-slate-700 dark:text-slate-300',
                alignment,
                className
            )}
            {...props}
        >
            {children}
        </td>
    );
}

function Empty({ colSpan, message, children }: { colSpan: number; message?: ReactNode; children?: ReactNode }) {
    return (
        <tr>
            <td colSpan={colSpan}>
                <div className="flex min-h-56 items-center justify-center px-6 py-10 text-center dark:text-slate-400">
                    <div>
                        {children}
                        {message ? (
                            <div className="mt-3 text-sm text-slate-500 dark:text-slate-400">{message}</div>
                        ) : null}
                    </div>
                </div>
            </td>
        </tr>
    );
}

const Table = Object.assign(Root, {
    Card,
    Thead,
    Tbody,
    Tr,
    Th,
    Td,
    Empty,
});

export default Table;