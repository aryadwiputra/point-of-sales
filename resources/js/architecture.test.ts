import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import process from 'node:process';
import { describe, expect, it } from 'vitest';

const sourceRoot = join(process.cwd(), 'resources/js');

function walk(directory) {
    return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
        const path = join(directory, entry.name);

        return entry.isDirectory() ? walk(path) : [path];
    });
}

const sourceFiles = walk(sourceRoot).filter(
    (file) => /\.(ts|tsx)$/.test(file) && !/\.test\.(ts|tsx)$/.test(file),
);

function importsOf(file) {
    return [...readFileSync(file, 'utf8').matchAll(/from\s+['"]([^'"]+)['"]/g)].map((match) => match[1]);
}

describe('frontend architecture', () => {
    it('keeps UI primitives free of framework and domain imports', () => {
        const uiRoot = join(sourceRoot, 'Components/UI');
        const allowed = /^(react$|react\/|react-i18next$|@headlessui\/react$|@tabler\/icons-react$|tailwind-merge$|\.\/)/;
        const violations = walk(uiRoot)
            .filter((file) => /\.(ts|tsx)$/.test(file) && !/\.test\.(ts|tsx)$/.test(file))
            .flatMap((file) => importsOf(file)
                .filter((specifier) => !allowed.test(specifier))
                .map((specifier) => `${relative(sourceRoot, file)} -> ${specifier}`));

        expect(violations).toEqual([]);
    });

    it('uses the App folder for dashboard chrome', () => {
        const legacy = /@\/Components\/Dashboard\/(AuthDropdown|LanguageSwitcher|LinkItem|LinkItemDropdown|Navbar|Notification|OutletSwitcher|SetupChecklist|Sidebar)/;
        const violations = sourceFiles
            .filter((file) => legacy.test(readFileSync(file, 'utf8')))
            .map((file) => relative(sourceRoot, file));

        expect(violations).toEqual([]);
    });

    it('keeps App components out of page modules', () => {
        const appRoot = join(sourceRoot, 'Components/App');
        const violations = walk(appRoot)
            .filter((file) => /\.(ts|tsx)$/.test(file))
            .flatMap((file) => importsOf(file)
                .filter((specifier) => specifier.includes('@/Pages') || specifier.includes('/Pages/'))
                .map((specifier) => `${relative(sourceRoot, file)} -> ${specifier}`));

        expect(violations).toEqual([]);
    });

    it('does not use raw native inputs outside the UI layer', () => {
        const violations = sourceFiles
            .filter((file) => !file.includes(join('Components', 'UI') + '/'))
            .filter((file) => /<input\b/.test(readFileSync(file, 'utf8')))
            .map((file) => relative(sourceRoot, file));

        expect(violations).toEqual([]);
    });

    it('does not use native date inputs outside the UI layer', () => {
        const violations = sourceFiles
            .filter((file) => !file.includes(join('Components', 'UI') + '/'))
            .filter((file) => /type=["'](date|datetime-local)["']/.test(readFileSync(file, 'utf8')))
            .map((file) => relative(sourceRoot, file));

        expect(violations).toEqual([]);
    });

    it('does not render icons inside page headings', () => {
        const violations = sourceFiles
            .filter((file) => /<h1[\s\S]*?<\/h1>/.test(readFileSync(file, 'utf8')))
            .filter((file) => {
                const headings = readFileSync(file, 'utf8').match(/<h1[\s\S]*?<\/h1>/g) ?? [];

                return headings.some((heading) => /<Icon|<svg/.test(heading));
            })
            .map((file) => relative(sourceRoot, file));

        expect(violations).toEqual([]);
    });

    it('uses PageHeader or a documented heading exception', () => {
        const allowed = new Set([
            'Components/App/Navbar.tsx',
            'Components/UI/PageHeader.tsx',
            'Themes/Modern/Components/UI/PageHeader.tsx',
            'Pages/Error.tsx',
            'Pages/Welcome.tsx',
            'Pages/Public/Contributing.tsx',
            'Pages/Public/Documentation.tsx',
            'Pages/Public/Features.tsx',
            'Pages/Public/Roadmap.tsx',
        ]);
        const violations = sourceFiles
            .filter((file) => /<h1\b/.test(readFileSync(file, 'utf8')))
            .map((file) => relative(sourceRoot, file))
            .filter((file) => !allowed.has(file));

        expect(violations).toEqual([]);
    });

    it('does not define local formatters or status badges outside shared utilities', () => {
        const allowed = new Set(['Utils/format.ts', 'Utils/status.ts', 'Pages/Public/Roadmap.tsx']);
        const pattern = /(?:function|const)\s+(formatCurrency|formatDate|formatDateTime|formatTime|formatNumber|formatPrice|formatPercentage|statusBadge)\b/;
        const violations = sourceFiles
            .filter((file) => !allowed.has(relative(sourceRoot, file)))
            .filter((file) => pattern.test(readFileSync(file, 'utf8')))
            .map((file) => relative(sourceRoot, file));

        expect(violations).toEqual([]);
    });

    it('does not use raw textarea elements outside the UI layer', () => {
        const violations = sourceFiles
            .filter((file) => !file.includes(join('Components', 'UI') + '/'))
            .filter((file) => /<textarea\b/.test(readFileSync(file, 'utf8')))
            .map((file) => relative(sourceRoot, file));

        expect(violations).toEqual([]);
    });

    it('keeps translation locales key-for-key aligned', () => {
        const flatten = (value, prefix = '') =>
            Object.entries(value).flatMap(([key, child]) => {
                const path = prefix ? `${prefix}.${key}` : key;
                return child && typeof child === 'object' && !Array.isArray(child)
                    ? flatten(child, path)
                    : [path];
            });
        const id = JSON.parse(readFileSync(join(sourceRoot, 'i18n/locales/id.json'), 'utf8'));
        const en = JSON.parse(readFileSync(join(sourceRoot, 'i18n/locales/en.json'), 'utf8'));

        expect(flatten(id).sort()).toEqual(flatten(en).sort());
    });

    it('uses shared formatters instead of direct locale formatting', () => {
        const allowed = new Set([
            'Utils/format.ts',
            'Components/UI/DateInput.tsx',
            'Pages/Public/Roadmap.tsx',
        ]);
        const pattern =
            /(?:toLocale(?:String|DateString|TimeString)\(\s*['"]id-ID['"]\s*\)|new Intl\.(?:NumberFormat|DateTimeFormat)\(\s*['"]id-ID['"])/;
        const violations = sourceFiles
            .filter((file) => !allowed.has(relative(sourceRoot, file)))
            .filter((file) => pattern.test(readFileSync(file, 'utf8')))
            .map((file) => relative(sourceRoot, file));

        expect(violations).toEqual([]);
    });

    it('does not leave Indonesian UI text in source literals', () => {
        const indonesian =
            /\b(belum|tidak|sudah|gagal|berhasil|simpan|hapus|tambah|ubah|cari|pilih|kembali|batal|tutup|buka|pelanggan|produk|supplier|retur|hutang|piutang|laporan|pengaturan|satuan|rekening|diskon|voucher|pesanan|meja|dapur|kasir|penjualan|pembayaran|catatan|tanggal|jumlah|harga|stok|gudang|kategori|wajib|opsional|jatuh tempo|sisa|transaksi|difinalisasi|nota)\b/i;
        const cssLike =
            /className|bg-|text-|border-|rounded|flex|grid|px-|py-|\bw-|\bh-|shadow|gap-|space-|font-|transition|hover:|dark:|sm:|md:|lg:/;
        const violations: string[] = [];

        for (const file of sourceFiles.filter((entry) => !entry.includes('/i18n/'))) {
            const source = readFileSync(file, 'utf8');
            const literal = /(['"`])((?:\\[\s\S]|(?!\1)[^\\])*?)\1/g;
            let match: RegExpExecArray | null;

            while ((match = literal.exec(source))) {
                const raw = match[2];
                if (raw.includes('\n') || cssLike.test(raw)) continue;

                const lineStart = source.lastIndexOf('\n', match.index) + 1;
                const before = source.slice(lineStart, match.index);
                if (/^\s*(\/\/|\*|\/\*|import\b)/.test(before)) continue;

                const text = raw.replace(/\$\{[^}]*\}/g, ' ');
                if (!indonesian.test(text)) continue;
                if (!/\s/.test(raw) && /^[a-z0-9_.:/-]+$/.test(raw)) continue;
                if (/^[a-z][a-zA-Z0-9]*(\.[a-zA-Z0-9_]+)+$/.test(raw)) continue;

                violations.push(
                    `${relative(sourceRoot, file)}:${source.slice(0, match.index).split('\n').length}: ${raw}`,
                );
            }
        }

        expect(violations).toEqual([]);
    });

    it('does not use raw tables outside the UI layer and documented exceptions', () => {
        const allowed = new Set([
            'Components/UI/Table.tsx',
            'Themes/Modern/Components/UI/Table.tsx',
            'Components/Receipt/PrintInvoiceView.tsx',
            'Pages/Public/Contributing.tsx',
            'Themes/Modern/Pages/Dashboard/AuditLogs/Show.tsx',
        ]);
        const violations = sourceFiles
            .filter((file) => /<table\b/.test(readFileSync(file, 'utf8')))
            .map((file) => relative(sourceRoot, file))
            .filter((file) => !allowed.has(file));

        expect(violations).toEqual([]);
    });

    it('does not use raw select elements in route pages', () => {
        const violations = walk(join(sourceRoot, 'Pages'))
            .filter((file) => /\.(ts|tsx)$/.test(file) && !/\.test\.(ts|tsx)$/.test(file))
            .filter((file) => /<select\b/.test(readFileSync(file, 'utf8')))
            .map((file) => relative(sourceRoot, file));

        expect(violations).toEqual([]);
    });

    it('does not import legacy primitives or Breeze components', () => {
        const legacy = /Components\/(Dashboard\/(Button|Checkbox|Input|InputSelect|ListBox|Modal|Search|Table|TextArea)|ApplicationLogo|DangerButton|Dropdown|InputError|InputLabel|Modal|NavLink|PrimaryButton|ResponsiveNavLink|SecondaryButton|TextInput)/;
        const violations = sourceFiles
            .filter((file) => legacy.test(readFileSync(file, 'utf8')))
            .map((file) => relative(sourceRoot, file));

        expect(violations).toEqual([]);
    });

    it('does not use raw buttons outside the UI layer', () => {
        const allowed = new Set([
            'Components/Public/PublicControls.tsx',
            'Pages/Auth/Login.tsx',
            'Pages/Public/Roadmap.tsx',
        ]);
        const violations = sourceFiles
            .filter((file) => !file.includes(join('Components', 'UI') + '/'))
            .filter((file) => /<button\b/.test(readFileSync(file, 'utf8')))
            .map((file) => relative(sourceRoot, file))
            .filter((file) => !allowed.has(file));

        expect(violations).toEqual([]);
    });

    it('does not use native blocking dialogs in UI code', () => {
        const violations = sourceFiles
            .filter((file) => /window\.confirm|[^.\w]confirm\(|window\.prompt|[^.\w]prompt\(|window\.alert|[^.\w]alert\(/.test(readFileSync(file, 'utf8')))
            .map((file) => relative(sourceRoot, file));

        expect(violations).toEqual([]);
    });

    it('does not use raw modal shells outside UI and layouts', () => {
        const allowed = /^(Components\/UI\/|Layouts\/|Themes\/Modern\/)/;
        const violations = sourceFiles
            .filter((file) => !allowed.test(relative(sourceRoot, file)))
            .filter((file) => /fixed inset-0/.test(readFileSync(file, 'utf8')))
            .map((file) => relative(sourceRoot, file));

        expect(violations).toEqual([]);
    });

    it('keeps the removed dead files deleted', () => {
        const removed = [
            'Pages/Dashboard.tsx',
            'Components/POS/index.tsx',
            'Components/POS/PaymentPanel.tsx',
            'Components/POS/SearchBar.tsx',
            'Components/POS/BarcodeScanner.tsx',
            'Components/POS/CartPanel.tsx',
            'Components/Checkbox.tsx',
            'Components/ApplicationLogo.tsx',
            'Components/DangerButton.tsx',
            'Components/Dropdown.tsx',
            'Components/InputError.tsx',
            'Components/InputLabel.tsx',
            'Components/Modal.tsx',
            'Components/NavLink.tsx',
            'Components/PrimaryButton.tsx',
            'Components/ResponsiveNavLink.tsx',
            'Components/SecondaryButton.tsx',
            'Components/TextInput.tsx',
            'Components/Dashboard/Button.tsx',
            'Components/Dashboard/Checkbox.tsx',
            'Components/Dashboard/Input.tsx',
            'Components/Dashboard/InputSelect.tsx',
            'Components/Dashboard/ListBox.tsx',
            'Components/Dashboard/Modal.tsx',
            'Components/Dashboard/Search.tsx',
            'Components/Dashboard/Table.tsx',
            'Components/Dashboard/TextArea.tsx',
            'Layouts/AuthenticatedLayout.tsx',
            'Layouts/GuestLayout.tsx',
        ];

        expect(removed.filter((file) => existsSync(join(sourceRoot, file)))).toEqual([]);
    });

    it('keeps radius within the documented scale', () => {
        const marketing = new Set([
            'Pages/Public/Contributing.tsx',
            'Pages/Welcome.tsx',
        ]);
        const violations = sourceFiles
            .flatMap((file) => {
                const source = readFileSync(file, 'utf8');
                const rel = relative(sourceRoot, file);
                const radii = [...source.matchAll(/rounded-(md|sm|3xl)/g)].map((match) => match[0]);
                const allowed = marketing.has(rel);

                return radii.filter(() => !allowed).map(() => rel);
            });

        expect(violations).toEqual([]);
    });

    it('keeps dark surfaces within the 3-tier contract', () => {
        const allowed = /^(dark:bg-slate-(100|200|600|700|800|900|950)(\/\d+)?|dark:bg-(primary|success|warning|danger|accent)-\d+(\/\d+)?)$/;
        const violations = sourceFiles
            .flatMap((file) => {
                const source = readFileSync(file, 'utf8');
                const rel = relative(sourceRoot, file);
                const surfaces = [...source.matchAll(/dark:bg-[a-z]+-\d+(?:\/\d+)?/g)]
                    .map((match) => match[0])
                    .filter((surface) => !allowed.test(surface));

                return surfaces.map(() => rel);
            });

        expect(violations).toEqual([]);
    });

    it('keeps classic pages/components decoupled from modern theme and modern UI off classic primitives', () => {
        const classicViolations = sourceFiles
            .filter((file) => /^(Pages|Components)\//.test(relative(sourceRoot, file)))
            .filter((file) => /@\/Themes\/Modern\//.test(readFileSync(file, 'utf8')))
            .map((file) => relative(sourceRoot, file));

        const modernViolations = sourceFiles
            .filter((file) => /^Themes\/Modern\//.test(relative(sourceRoot, file)))
            .flatMap((file) =>
                importsOf(file)
                    .filter(
                        (specifier) =>
                            specifier.startsWith('@/Pages/') ||
                            specifier.startsWith('@/Components/App/') ||
                            (specifier.startsWith('@/Components/UI/') && specifier !== '@/Components/UI/cn'),
                    )
                    .map((specifier) => `${relative(sourceRoot, file)} -> ${specifier}`),
            );

        expect(classicViolations).toEqual([]);
        expect(modernViolations).toEqual([]);
    });
});