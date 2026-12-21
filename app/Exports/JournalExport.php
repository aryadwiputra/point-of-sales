<?php

namespace App\Exports;

use App\Models\Payable;
use App\Models\Transaction;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;

/**
 * Accounting connector (Fase C v3.3): a double-entry style journal that
 * accounting software can import directly. Each row is one debit or credit
 * leg; the "Jenis" column separates sales from purchase entries.
 *
 * Sales: debit Kas/Bank (or Piutang for pay-later), credit Penjualan and PPN.
 * Purchases: debit Persediaan, credit Utang Dagang and Kas (payments).
 */
class JournalExport implements FromCollection, ShouldAutoSize, WithHeadings, WithMapping
{
    protected Request $request;

    /**
     * Warehouse ids the operator is allowed to export. Null means unrestricted.
     *
     * @var array<int>|null
     */
    protected ?array $warehouseIds;

    protected bool $includeLegacy;

    /**
     * @param  array<int>|null  $warehouseIds
     */
    public function __construct(Request $request, ?array $warehouseIds = null, bool $includeLegacy = false)
    {
        $this->request = $request;
        $this->warehouseIds = $warehouseIds;
        $this->includeLegacy = $includeLegacy;
    }

    public function collection(): Collection
    {
        $rows = [];

        $rows = array_merge($rows, $this->salesRows());
        $rows = array_merge($rows, $this->purchaseRows());

        usort($rows, fn ($a, $b) => strcmp($a['date'], $b['date']));

        return collect($rows);
    }

    /**
     * @return array<int, array{date: string, ref: string, jenis: string, deskripsi: string, debit: int, kredit: int}>
     */
    private function salesRows(): array
    {
        return Transaction::query()
            ->with(['customer:id,name', 'tenders:id,transaction_id,method,amount'])
            ->when($this->warehouseIds !== null, function ($query) {
                $query->where(function ($query) {
                    if ($this->warehouseIds === []) {
                        if ($this->includeLegacy) {
                            $query->whereNull('warehouse_id');
                        } else {
                            $query->whereRaw('1 = 0');
                        }

                        return;
                    }

                    $query->whereIn('warehouse_id', $this->warehouseIds);
                    if ($this->includeLegacy) {
                        $query->orWhereNull('warehouse_id');
                    }
                });
            })
            ->when($this->request->start_date, fn ($q, $d) => $q->whereDate('created_at', '>=', $d))
            ->when($this->request->end_date, fn ($q, $d) => $q->whereDate('created_at', '<=', $d))
            ->orderBy('created_at')
            ->get()
            ->flatMap(fn (Transaction $transaction) => $this->journaliseSale($transaction))
            ->all();
    }

    /**
     * @return array{date: string, ref: string, jenis: string, deskripsi: string, debit: int, kredit: int}[]
     */
    private function journaliseSale(Transaction $transaction): array
    {
        $date = $transaction->created_at->format('Y-m-d');
        $ref = $transaction->invoice;
        $rows = [];

        // Debit side: where the money went (cash/bank) or the receivable.
        $debitAccount = $transaction->payment_method === 'pay_later'
            ? 'Piutang'
            : ($transaction->payment_method === 'bank_transfer' ? 'Bank' : 'Kas');
        $rows[] = [
            'date' => $date,
            'ref' => $ref,
            'jenis' => 'Penjualan',
            'deskripsi' => $debitAccount.' — '.$ref,
            'debit' => (int) $transaction->grand_total,
            'kredit' => 0,
        ];

        // Credit side: revenue net of tax, plus the tax payable.
        $revenue = max(0, (int) $transaction->grand_total - (int) $transaction->tax_total);
        $rows[] = [
            'date' => $date,
            'ref' => $ref,
            'jenis' => 'Penjualan',
            'deskripsi' => 'Penjualan — '.$ref,
            'debit' => 0,
            'kredit' => $revenue,
        ];

        if ((int) $transaction->tax_total > 0) {
            $rows[] = [
                'date' => $date,
                'ref' => $ref,
                'jenis' => 'Penjualan',
                'deskripsi' => 'PPN Keluaran — '.$ref,
                'debit' => 0,
                'kredit' => (int) $transaction->tax_total,
            ];
        }

        return $rows;
    }

    /**
     * @return array<int, array{date: string, ref: string, jenis: string, deskripsi: string, debit: int, kredit: int}>
     */
    private function purchaseRows(): array
    {
        return Payable::query()
            ->with('supplier:id,name', 'payments:id,payable_id,amount,paid_at')
            ->when($this->request->start_date, fn ($q, $d) => $q->whereDate('created_at', '>=', $d))
            ->when($this->request->end_date, fn ($q, $d) => $q->whereDate('created_at', '<=', $d))
            ->orderBy('created_at')
            ->get()
            ->flatMap(fn (Payable $payable) => $this->journalisePurchase($payable))
            ->all();
    }

    /**
     * @return array{date: string, ref: string, jenis: string, deskripsi: string, debit: int, kredit: int}[]
     */
    private function journalisePurchase(Payable $payable): array
    {
        $date = $payable->created_at->format('Y-m-d');
        $ref = $payable->document_number ?? ('PYT-'.$payable->id);
        $supplierName = $payable->supplier?->name ?? '-';
        $rows = [];

        // Debit: inventory received.
        $rows[] = [
            'date' => $date,
            'ref' => $ref,
            'jenis' => 'Pembelian',
            'deskripsi' => 'Persediaan — '.$supplierName,
            'debit' => (int) round($payable->total),
            'kredit' => 0,
        ];

        // Credit: trade payable for the unpaid remainder.
        $unpaid = max(0, (float) $payable->total - (float) $payable->paid);
        if ($unpaid > 0) {
            $rows[] = [
                'date' => $date,
                'ref' => $ref,
                'jenis' => 'Pembelian',
                'deskripsi' => 'Utang Dagang — '.$supplierName,
                'debit' => 0,
                'kredit' => (int) round($unpaid),
            ];
        }

        // Credit: cash paid so far.
        if ((float) $payable->paid > 0) {
            $rows[] = [
                'date' => $date,
                'ref' => $ref,
                'jenis' => 'Pembelian',
                'deskripsi' => 'Kas — '.$supplierName,
                'debit' => 0,
                'kredit' => (int) round($payable->paid),
            ];
        }

        return $rows;
    }

    public function headings(): array
    {
        return ['Tanggal', 'Ref', 'Jenis', 'Deskripsi', 'Debit', 'Kredit'];
    }

    public function map($row): array
    {
        return [$row['date'], $row['ref'], $row['jenis'], $row['deskripsi'], $row['debit'], $row['kredit']];
    }
}
