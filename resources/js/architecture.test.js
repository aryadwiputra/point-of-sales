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
    (file) => /\.(js|jsx)$/.test(file) && !/\.test\.(js|jsx)$/.test(file),
);

function importsOf(file) {
    return [...readFileSync(file, 'utf8').matchAll(/from\s+['"]([^'"]+)['"]/g)].map((match) => match[1]);
}

describe('frontend architecture', () => {
    it('keeps UI primitives free of framework and domain imports', () => {
        const uiRoot = join(sourceRoot, 'Components/UI');
        const allowed = /^(react$|react\/|@headlessui\/react$|@tabler\/icons-react$|\.\/)/;
        const violations = walk(uiRoot)
            .filter((file) => /\.(js|jsx)$/.test(file) && !/\.test\.(js|jsx)$/.test(file))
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
            .filter((file) => /\.(js|jsx)$/.test(file))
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

    it('does not use raw select elements in route pages', () => {
        const violations = walk(join(sourceRoot, 'Pages'))
            .filter((file) => /\.(js|jsx)$/.test(file) && !/\.test\.(js|jsx)$/.test(file))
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
        const violations = sourceFiles
            .filter((file) => !file.includes(join('Components', 'UI') + '/'))
            .filter((file) => /<button\b/.test(readFileSync(file, 'utf8')))
            .map((file) => relative(sourceRoot, file));

        expect(violations).toEqual([]);
    });

    it('does not use native blocking dialogs in UI code', () => {
        const violations = sourceFiles
            .filter((file) => /window\.confirm|[^.\w]confirm\(|window\.prompt|[^.\w]prompt\(|window\.alert|[^.\w]alert\(/.test(readFileSync(file, 'utf8')))
            .map((file) => relative(sourceRoot, file));

        expect(violations).toEqual([]);
    });

    it('does not use raw modal shells outside UI and layouts', () => {
        const allowed = /^(Components\/UI\/|Layouts\/)/;
        const violations = sourceFiles
            .filter((file) => !allowed.test(relative(sourceRoot, file)))
            .filter((file) => /fixed inset-0/.test(readFileSync(file, 'utf8')))
            .map((file) => relative(sourceRoot, file));

        expect(violations).toEqual([]);
    });

    it('keeps the removed dead files deleted', () => {
        const removed = [
            'Pages/Dashboard.jsx',
            'Components/POS/index.jsx',
            'Components/POS/PaymentPanel.jsx',
            'Components/POS/SearchBar.jsx',
            'Components/POS/BarcodeScanner.jsx',
            'Components/POS/CartPanel.jsx',
            'Components/Checkbox.jsx',
            'Components/ApplicationLogo.jsx',
            'Components/DangerButton.jsx',
            'Components/Dropdown.jsx',
            'Components/InputError.jsx',
            'Components/InputLabel.jsx',
            'Components/Modal.jsx',
            'Components/NavLink.jsx',
            'Components/PrimaryButton.jsx',
            'Components/ResponsiveNavLink.jsx',
            'Components/SecondaryButton.jsx',
            'Components/TextInput.jsx',
            'Components/Dashboard/Button.jsx',
            'Components/Dashboard/Checkbox.jsx',
            'Components/Dashboard/Input.jsx',
            'Components/Dashboard/InputSelect.jsx',
            'Components/Dashboard/ListBox.jsx',
            'Components/Dashboard/Modal.jsx',
            'Components/Dashboard/Search.jsx',
            'Components/Dashboard/Table.jsx',
            'Components/Dashboard/TextArea.jsx',
            'Layouts/AuthenticatedLayout.jsx',
            'Layouts/GuestLayout.jsx',
        ];

        expect(removed.filter((file) => existsSync(join(sourceRoot, file)))).toEqual([]);
    });
});