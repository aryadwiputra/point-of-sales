import Table from "@/Components/UI/Table";
import { formatCurrency } from "@/Utils/format";

export default function InsightsLoyalty({ loyaltyPerformance }) {
    const loyaltySummary = loyaltyPerformance?.summary || {};
    const loyaltyTopMembers = loyaltyPerformance?.top_members || [];

    return (
        <Table.Card title="Loyalty Performance Summary">
            <div className="mb-4 grid gap-3 md:grid-cols-2">
                <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Total Member
                    </p>
                    <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                        {(loyaltySummary.total_members ?? 0).toLocaleString("id-ID")}
                    </p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Saldo Poin
                    </p>
                    <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                        {(loyaltySummary.points_balance_total ?? 0).toLocaleString("id-ID")}
                    </p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Poin Earned
                    </p>
                    <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                        {(loyaltySummary.points_earned ?? 0).toLocaleString("id-ID")}
                    </p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Poin Redeemed
                    </p>
                    <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                        {(loyaltySummary.points_redeemed ?? 0).toLocaleString("id-ID")}
                    </p>
                </div>
            </div>
            <div className="mb-4 flex flex-wrap gap-2">
                {Object.entries(
                    loyaltySummary.tier_distribution || {}
                ).map(([tier, count]) => (
                    <span
                        key={tier}
                        className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    >
                        {tier.toUpperCase()}:{" "}
                        {Number(count).toLocaleString("id-ID")}
                    </span>
                ))}
            </div>
            <div className="mb-4 grid gap-3 md:grid-cols-3">
                <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Voucher Aktif
                    </p>
                    <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                        {(
                            loyaltySummary.voucher_summary
                                ?.active ?? 0
                        ).toLocaleString("id-ID")}
                    </p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Voucher Digunakan
                    </p>
                    <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                        {(
                            loyaltySummary.voucher_summary?.used ??
                            0
                        ).toLocaleString("id-ID")}
                    </p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Nominal Voucher
                    </p>
                    <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                        {formatCurrency(
                            loyaltySummary.voucher_discount_total ??
                                0
                        )}
                    </p>
                </div>
            </div>
            <Table>
                <Table.Thead>
                    <tr>
                        <Table.Th>Member</Table.Th>
                        <Table.Th>Tier</Table.Th>
                        <Table.Th className="text-right">Poin</Table.Th>
                        <Table.Th className="text-right">Total Belanja</Table.Th>
                    </tr>
                </Table.Thead>
                <Table.Tbody>
                    {loyaltyTopMembers.length > 0 ? (
                        loyaltyTopMembers.map((member) => (
                            <tr key={member.id}>
                                <Table.Td>{member.name}</Table.Td>
                                <Table.Td>
                                    {(member.loyalty_tier || "-")
                                        .replace("_", " ")
                                        .toUpperCase()}
                                </Table.Td>
                                <Table.Td className="text-right">
                                    {member.loyalty_points.toLocaleString(
                                        "id-ID"
                                    )}
                                </Table.Td>
                                <Table.Td className="text-right">
                                    {formatCurrency(
                                        member.loyalty_total_spent
                                    )}
                                </Table.Td>
                            </tr>
                        ))
                    ) : (
                        <Table.Empty
                            colSpan={4}
                            message="Belum ada member loyalty."
                        />
                    )}
                </Table.Tbody>
            </Table>
        </Table.Card>
    );
}