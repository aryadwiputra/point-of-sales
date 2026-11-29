import { cn } from './cn';

function Card({ icon, title, className, children }) {
    return (
        <div className={cn('rounded-t-xl border border-slate-200 bg-white px-4 py-3', className)}>
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                {icon}
                {title}
            </div>
            {children}
        </div>
    );
}

function Root({ className, children }) {
    return (
        <div className="w-full overflow-x-auto rounded-b-xl border border-t-0 border-slate-200">
            <table className={cn('w-full border-collapse text-sm', className)}>{children}</table>
        </div>
    );
}

function Thead({ className, children }) {
    return (
        <thead className={cn('border-b border-slate-200 bg-slate-50', className)}>{children}</thead>
    );
}

function Tbody({ className, children }) {
    return (
        <tbody className={cn('divide-y divide-slate-200 bg-white', className)}>{children}</tbody>
    );
}

function Tr({ className, children, ...props }) {
    return (
        <tr className={cn('transition hover:bg-slate-50', className)} {...props}>
            {children}
        </tr>
    );
}

function Th({ className, children, ...props }) {
    return (
        <th
            scope="col"
            className={cn('h-11 px-4 text-left align-middle font-medium text-slate-600', className)}
            {...props}
        >
            {children}
        </th>
    );
}

function Td({ className, children, ...props }) {
    return (
        <td
            className={cn('whitespace-nowrap px-4 py-3 align-middle text-slate-700', className)}
            {...props}
        >
            {children}
        </td>
    );
}

function Empty({ colSpan, message, children }) {
    return (
        <tr>
            <td colSpan={colSpan}>
                <div className="flex min-h-56 items-center justify-center px-6 py-10 text-center">
                    <div>
                        {children}
                        {message ? <div className="mt-3 text-sm text-slate-500">{message}</div> : null}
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