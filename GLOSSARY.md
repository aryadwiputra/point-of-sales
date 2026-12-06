# Dikasir

Point of sale untuk usaha kecil: multi-gudang, purchasing, receivables/payables, CRM, WhatsApp gateway, mode offline, dan REST API.

## Language

### UI Design

**Surface**:
Kontainer kartu/panel yang berisi konten (kartu produk, panel, tabel). Berbatas `rounded-xl` (kartu) atau `rounded-2xl` (modal/drawer/hero).
_Avoid_: Box, panel, container

**Page**:
Latar belakang halaman penuh di belakang semua **Surface**. Di dark mode selalu `slate-950`.
_Avoid_: Background, canvas

**Elevated**:
Elemen yang naik di atas **Surface** — dropdown, popover, panel nested, hover row. Di dark mode `slate-800` (atau `slate-700` untuk divider/knob).
_Avoid_: Overlay, floating

**Stat Tile**:
Kartu ringkasan metrik tunggal. Selalu lewat `UI/StatCard` (variant `tone` datar atau `gradient`).
_Avoid_: StatCard, KPI card, widget

**Radius Scale**:
Satu skala untuk semua sudut: kontrol `rounded-lg`, kartu/surface `rounded-xl`, modal/drawer/hero `rounded-2xl`, badge/pill/dot `rounded-full`. Tidak ada `rounded-md`/`rounded-sm`/`rounded-3xl` di luar CTA marketing.
_Avoid_: Mixed radii

### Domain

**Outlet**:
Cabang fisik yang punya stok, shift, dan area dine-in sendiri. `PUSAT` adalah gudang/dapur pusat non-sales.
_Avoid_: Branch, store, location

**Shift**:
Sesi kerja kasir dalam satu outlet dengan modal awal dan rekonsiliasi kas.
_Avoid_: Session, period

**Stock Opname**:
Sesi penghitungan stok fisik dibandingkan stok sistem per gudang.
_Avoid_: Stock take, inventory count

**Receivable / Payable**:
Piutang (uang masuk dari pelanggan) dan hutang (uang keluar ke supplier), masing-masing dengan invoice dan umur (aging).
_Avoid_: Debt, credit, AR/AP

**Dine-In**:
Pesanan makan di tempat dengan meja, area, dan bill yang bisa digabung/dipecah.
_Avoid_: Eat-in, table service