import { Link } from "@inertiajs/react";
import Badge from "@/Components/UI/Badge";
import Button from "@/Components/UI/Button";
import Table from "@/Components/UI/Table";
import { formatCurrency } from "@/Utils/format";
import {
    IconPrinter,
    IconBuildingBank,
    IconBrandWhatsapp,
} from "@tabler/icons-react";

export default function HistoryTable({
    rows,
    currentPage,
    perPage,
    canCreateSalesReturn,
    canConfirmPayment,
    canCreateCrmCampaign,
    onConfirmPayment,
}) {
    return (
        <Table.Card title="Riwayat Transaksi" className="hidden sm:block">
            <Table>
                <Table.Thead>
                    <Table.Tr>
                        <Table.Th>No</Table.Th>
                        <Table.Th>Invoice</Table.Th>
                        <Table.Th>Tanggal</Table.Th>
                        <Table.Th>Kasir</Table.Th>
                        <Table.Th>Pelanggan</Table.Th>
                        <Table.Th align="center">Item</Table.Th>
                        <Table.Th align="right">Total</Table.Th>
                        <Table.Th align="center">Status</Table.Th>
                        <Table.Th align="center">Aksi</Table.Th>
                    </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                    {rows.length > 0 ? (
                        rows.map((transaction, index) => (
                            <Table.Tr key={transaction.id}>
                                <Table.Td>
                                    {index + 1 + (currentPage - 1) * perPage}
                                </Table.Td>
                                <Table.Td>
                                    <span className="font-semibold text-slate-900 dark:text-white">
                                        {transaction.invoice}
                                    </span>
                                </Table.Td>
                                <Table.Td>{transaction.created_at}</Table.Td>
                                <Table.Td>{transaction.cashier?.name ?? "-"}</Table.Td>
                                <Table.Td>
                                    <Badge tone="slate">
                                        {transaction.customer?.name ?? "Umum"}
                                    </Badge>
                                </Table.Td>
                                <Table.Td align="center">
                                    <Badge tone="primary">{transaction.total_items ?? 0}</Badge>
                                </Table.Td>
                                <Table.Td align="right">
                                    <span className="font-semibold text-slate-900 dark:text-white">
                                        {formatCurrency(transaction.grand_total ?? 0)}
                                    </span>
                                </Table.Td>
                                <Table.Td align="center">
                                    {transaction.payment_method === "pay_later" &&
                                    transaction.payment_status !== "paid" ? (
                                        <Badge tone="warning">Piutang</Badge>
                                    ) : transaction.payment_status === "paid" ? (
                                        <Badge tone="success">Lunas</Badge>
                                    ) : transaction.payment_status === "pending" &&
                                      canConfirmPayment ? (
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => onConfirmPayment(transaction)}
                                            className="h-auto rounded-full bg-warning-100 px-2 py-1 text-xs text-warning-700 hover:bg-warning-200 dark:bg-warning-900/30 dark:text-warning-400 dark:hover:bg-warning-900/50"
                                        >
                                            Pending - Konfirmasi
                                        </Button>
                                    ) : (
                                        <Badge tone="danger">
                                            {transaction.payment_status ?? "-"}
                                        </Badge>
                                    )}
                                </Table.Td>
                                <Table.Td align="center">
                                    <div className="flex items-center justify-center gap-2">
                                        {canCreateSalesReturn ? (
                                            transaction.can_create_sales_return ? (
                                                <Link
                                                    href={route(
                                                        "sales-returns.create",
                                                        transaction.id
                                                    )}
                                                    className="inline-flex items-center justify-center rounded-lg bg-warning-50 px-3 py-2 text-xs font-semibold text-warning-700 hover:bg-warning-100 dark:bg-warning-950/30 dark:text-warning-300"
                                                    title="Buat retur"
                                                >
                                                    Retur
                                                </Link>
                                            ) : (
                                                <span className="inline-flex items-center justify-center rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                                                    Retur selesai
                                                </span>
                                            )
                                        ) : null}
                                        <a
                                            href={`https://wa.me/?text=${encodeURIComponent(
                                                `Invoice ${transaction.invoice}: ${route(
                                                    "transactions.public",
                                                    transaction.invoice,
                                                    { token: transaction.access_token }
                                                )}`
                                            )}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            aria-label="Bagikan ke WhatsApp"
                                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-green-50 text-green-600 transition-colors hover:bg-green-100 hover:text-green-700 dark:bg-green-900/30 dark:hover:bg-green-900/50"
                                            title="Bagikan ke WhatsApp"
                                        >
                                            <IconBrandWhatsapp size={18} />
                                        </a>
                                        {canCreateCrmCampaign && (
                                            <Link
                                                href={route(
                                                    "transactions.share-campaign",
                                                    transaction.id
                                                )}
                                                method="post"
                                                as="button"
                                                aria-label="Buat campaign share"
                                                className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary-50 text-primary-600 transition-colors hover:bg-primary-100 hover:text-primary-700 dark:bg-primary-950/30 dark:hover:bg-primary-950/50"
                                                title="Buat campaign share"
                                            >
                                                <IconBuildingBank size={18} />
                                            </Link>
                                        )}
                                        <Link
                                            href={route(
                                                "transactions.print",
                                                transaction.invoice
                                            )}
                                            aria-label="Cetak Struk"
                                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-primary-50 hover:text-primary-600 dark:hover:bg-primary-950/50"
                                            title="Cetak Struk"
                                        >
                                            <IconPrinter size={18} />
                                        </Link>
                                    </div>
                                </Table.Td>
                            </Table.Tr>
                        ))
                    ) : (
                        <Table.Empty colSpan={9} message="Belum ada transaksi." />
                    )}
                </Table.Tbody>
            </Table>
        </Table.Card>
    );
}
