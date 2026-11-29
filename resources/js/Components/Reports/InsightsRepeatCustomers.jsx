import Table from "@/Components/UI/Table";
import { formatCurrency, formatDateTime } from "@/Utils/format";

export default function InsightsRepeatCustomers({ repeatCustomerMetrics }) {
    const repeatSummary = repeatCustomerMetrics?.summary || {};
    const topRepeatCustomers = repeatCustomerMetrics?.top_customers || [];

    return (
        <Table.Card title="Repeat Customer Metrics">
            <div className="mb-4 grid gap-3 md:grid-cols-3">
                <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Repeat Revenue
                    </p>
                    <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                        {formatCurrency(
                            repeatSummary.repeat_revenue_total ?? 0
                        )}
                    </p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Revenue Member
                    </p>
                    <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                        {formatCurrency(
                            repeatSummary.member_revenue_total ?? 0
                        )}
                    </p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Revenue Non-Member
                    </p>
                    <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                        {formatCurrency(
                            repeatSummary.non_member_revenue_total ?? 0
                        )}
                    </p>
                </div>
            </div>
            <Table>
                <Table.Thead>
                    <tr>
                        <Table.Th>Pelanggan</Table.Th>
                        <Table.Th>Status</Table.Th>
                        <Table.Th className="text-right">Transaksi</Table.Th>
                        <Table.Th className="text-right">Omzet</Table.Th>
                        <Table.Th className="text-right">Avg Basket</Table.Th>
                        <Table.Th>Last Purchase</Table.Th>
                    </tr>
                </Table.Thead>
                <Table.Tbody>
                    {topRepeatCustomers.length > 0 ? (
                        topRepeatCustomers.map((item) => (
                            <tr key={item.customer_id}>
                                <Table.Td>
                                    <div>
                                        <p className="font-semibold text-slate-900 dark:text-slate-100">
                                            {item.customer_name}
                                        </p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            {item.loyalty_tier
                                                ? item.loyalty_tier
                                                      .replace("_", " ")
                                                      .toUpperCase()
                                                : "Non-member"}
                                        </p>
                                    </div>
                                </Table.Td>
                                <Table.Td>
                                    <span
                                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                                            item.is_loyalty_member
                                                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                                                : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                        }`}
                                    >
                                        {item.is_loyalty_member
                                            ? "Member"
                                            : "Non-member"}
                                    </span>
                                </Table.Td>
                                <Table.Td className="text-right">
                                    {item.orders_count}
                                </Table.Td>
                                <Table.Td className="text-right">
                                    {formatCurrency(item.revenue_total)}
                                </Table.Td>
                                <Table.Td className="text-right">
                                    {formatCurrency(item.average_basket)}
                                </Table.Td>
                                <Table.Td>
                                    {formatDateTime(item.last_purchase_at, {
                                        dateStyle: "medium",
                                        timeStyle: "short",
                                    })}
                                </Table.Td>
                            </tr>
                        ))
                    ) : (
                        <Table.Empty
                            colSpan={6}
                            message="Belum ada pelanggan repeat pada periode ini."
                        />
                    )}
                </Table.Tbody>
            </Table>
        </Table.Card>
    );
}