# Action & DTO Convention

- Action = satu use case tulis. Nama: `CreateSalesReturnAction`, `ApproveStockOpnameAction`.
- Signature: `public function execute(XxxData $data): XxxResult`.
- Action tidak boleh menyentuh `Request`, `Response`, atau `Inertia`.
- Transaksi DB dan lock berada di dalam Action/Service, bukan controller.
- DTO: `final readonly class` di `app/Data/{Domain}`.
- Service menyimpan logika domain yang dipakai lebih dari satu Action.