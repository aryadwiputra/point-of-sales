import Button from "@/Components/UI/Button";
import Table from "@/Components/UI/Table";
import { formatCurrency, formatDateTime } from "@/Utils/format";
import { useState } from "react";

export default function InsightsTables({
    topSellingProducts,
    lowPerformingProducts,
    marginByProduct,
    marginByCategory,
    cashierPerformance,
}) {
    const [marginView, setMarginView] = useState("product");

    const marginRows =
        marginView === "product" ? marginByProduct : marginByCategory;

    return (
        <>
            <Table.Card title="Top Selling Products">
                <Table>
                    <Table.Thead>
                        <tr>
                            <Table.Th>Produk</Table.Th>
                            <Table.Th>Kategori</Table.Th>
                            <Table.Th className="text-right">Qty</Table.Th>
                            <Table.Th className="text-right">Omzet</Table.Th>
                            <Table.Th className="text-right">Profit</Table.Th>
                        </tr>
                    </Table.Thead>
                    <Table.Tbody>
                        {topSellingProducts.length > 0 ? (
                            topSellingProducts.map((item) => (
                                <tr key={item.product_id}>
                                    <Table.Td>
                                        <div>
                                            <p className="font-semibold text-slate-900 dark:text-slate-100">
                                                {item.product_title}
                                            </p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                {item.product_sku || "-"}
                                            </p>
                                        </div>
                                    </Table.Td>
                                    <Table.Td>{item.category_name || "-"}</Table.Td>
                                    <Table.Td className="text-right">{item.qty_sold}</Table.Td>
                                    <Table.Td className="text-right">{formatCurrency(item.revenue_total)}</Table.Td>
                                    <Table.Td className="text-right">{formatCurrency(item.profit_total)}</Table.Td>
                                </tr>
                            ))
                        ) : (
                            <Table.Empty colSpan={5} message="Belum ada data top selling pada periode ini." />
                        )}
                    </Table.Tbody>
                </Table>
            </Table.Card>

            <Table.Card title="Low Performing Products">
                <Table>
                    <Table.Thead>
                        <tr>
                            <Table.Th>Produk</Table.Th>
                            <Table.Th>Stok</Table.Th>
                            <Table.Th className="text-right">Qty Sold</Table.Th>
                            <Table.Th className="text-right">Omzet</Table.Th>
                            <Table.Th>Last Sold</Table.Th>
                        </tr>
                    </Table.Thead>
                    <Table.Tbody>
                        {lowPerformingProducts.length > 0 ? (
                            lowPerformingProducts.map((item) => (
                                <tr key={item.product_id}>
                                    <Table.Td>
                                        <div>
                                            <p className="font-semibold text-slate-900 dark:text-slate-100">
                                                {item.product_title}
                                            </p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                {item.category_name || "-"}
                                            </p>
                                        </div>
                                    </Table.Td>
                                    <Table.Td>{item.current_stock}</Table.Td>
                                    <Table.Td className="text-right">{item.qty_sold}</Table.Td>
                                    <Table.Td className="text-right">{formatCurrency(item.revenue_total)}</Table.Td>
                                    <Table.Td>{formatDateTime(item.last_sold_at, { dateStyle: "medium", timeStyle: "short" })}</Table.Td>
                                </tr>
                            ))
                        ) : (
                            <Table.Empty colSpan={5} message="Belum ada data low performing pada periode ini." />
                        )}
                    </Table.Tbody>
                </Table>
            </Table.Card>

            <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-col gap-3 border-b border-slate-100 p-5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                            Margin per Produk / Kategori
                        </h2>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            Perbandingan omzet, profit, dan margin kotor.
                        </p>
                    </div>
                    <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setMarginView("product")}
                            className={`h-auto px-3 py-2 text-sm ${marginView === "product" ? "bg-white text-primary-600 shadow dark:bg-slate-900" : "text-slate-600 dark:text-slate-300"}`}
                        >
                            Per Produk
                        </Button>
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setMarginView("category")}
                            className={`h-auto px-3 py-2 text-sm ${marginView === "category" ? "bg-white text-primary-600 shadow dark:bg-slate-900" : "text-slate-600 dark:text-slate-300"}`}
                        >
                            Per Kategori
                        </Button>
                    </div>
                </div>
                <Table>
                    <Table.Thead>
                        <tr>
                            <Table.Th>{marginView === "product" ? "Produk" : "Kategori"}</Table.Th>
                            <Table.Th className="text-right">Qty</Table.Th>
                            <Table.Th className="text-right">Omzet</Table.Th>
                            <Table.Th className="text-right">Profit</Table.Th>
                            <Table.Th className="text-right">Margin %</Table.Th>
                        </tr>
                    </Table.Thead>
                    <Table.Tbody>
                        {marginRows.length > 0 ? (
                            marginRows.map((item, index) => (
                                <tr key={`${marginView}-${index}`}>
                                    <Table.Td>
                                        {marginView === "product"
                                            ? item.product_title
                                            : item.category_name}
                                    </Table.Td>
                                    <Table.Td className="text-right">{item.qty_sold}</Table.Td>
                                    <Table.Td className="text-right">{formatCurrency(item.revenue_total)}</Table.Td>
                                    <Table.Td className="text-right">{formatCurrency(item.profit_total)}</Table.Td>
                                    <Table.Td className="text-right">{item.margin_percentage}%</Table.Td>
                                </tr>
                            ))
                        ) : (
                            <Table.Empty colSpan={5} message="Belum ada data margin pada periode ini." />
                        )}
                    </Table.Tbody>
                </Table>
            </div>

            <Table.Card title="Cashier Performance">
                <Table>
                    <Table.Thead>
                        <tr>
                            <Table.Th>Kasir</Table.Th>
                            <Table.Th className="text-right">Transaksi</Table.Th>
                            <Table.Th className="text-right">Items Sold</Table.Th>
                            <Table.Th className="text-right">Omzet</Table.Th>
                            <Table.Th className="text-right">Profit</Table.Th>
                            <Table.Th className="text-right">Avg Basket</Table.Th>
                        </tr>
                    </Table.Thead>
                    <Table.Tbody>
                        {cashierPerformance.length > 0 ? (
                            cashierPerformance.map((item) => (
                                <tr key={item.cashier_id}>
                                    <Table.Td>{item.cashier_name}</Table.Td>
                                    <Table.Td className="text-right">{item.orders_count}</Table.Td>
                                    <Table.Td className="text-right">{item.items_sold}</Table.Td>
                                    <Table.Td className="text-right">{formatCurrency(item.revenue_total)}</Table.Td>
                                    <Table.Td className="text-right">{formatCurrency(item.profit_total)}</Table.Td>
                                    <Table.Td className="text-right">{formatCurrency(item.average_basket)}</Table.Td>
                                </tr>
                            ))
                        ) : (
                            <Table.Empty colSpan={6} message="Belum ada data performa kasir pada periode ini." />
                        )}
                    </Table.Tbody>
                </Table>
            </Table.Card>
        </>
    );
}