import i18n from "@/i18n";
import axios from "axios";
// ponytail: raw ESC/POS byte generator — no heavy lib, 58mm/80mm + cutter + drawer kick
// Upgrade path: image/logo support, codepage mapping if store sells non-ASCII heavy.

const ESC = 0x1b;
const GS = 0x1d;

function textBytes(text) {
    return Array.from(new TextEncoder().encode(text));
}

function buildReceiptBytes(data, paperSize = "80mm") {
    const width = paperSize === "58mm" ? 32 : 48;
    const bytes = [];

    // Init: ESC @, codepage off, no upside down
    bytes.push(ESC, 0x40);

    const center = (text) => {
        const pad = Math.max(0, Math.floor((width - text.length) / 2));
        bytes.push(...textBytes(" ".repeat(pad) + text + "\n"));
    };
    const leftRight = (l, r) => {
        const space = Math.max(1, width - l.length - r.length);
        bytes.push(...textBytes(l + " ".repeat(space) + r + "\n"));
    };
    const line = () => {
        bytes.push(...textBytes("-".repeat(width) + "\n"));
    };
    const emphasize = (on) => {
        bytes.push(ESC, 0x45, on ? 0x01 : 0x00);
    };

    emphasize(true);
    center(data.store_name || "Dikasir");
    emphasize(false);
    if (data.store_address) center(data.store_address.slice(0, width));
    if (data.store_phone) center(`Telp: ${data.store_phone}`);
    line();
    leftRight(`#${data.invoice}`, data.created_at || "");
    if (data.cashier) leftRight(i18n.t("common.labels.cashier"), data.cashier);
    if (data.customer_name) leftRight(i18n.t("customers.title"), data.customer_name);
    if (data.order_type_label) leftRight(i18n.t("common.labels.type"), data.order_type_label);
    line();

    for (const item of data.items || []) {
        const name = `${item.qty}x ${item.name}`.slice(0, width);
        bytes.push(...textBytes(name + "\n"));
        leftRight("", data.money(item.price));
    }

    line();
    leftRight(i18n.t("common.labels.subtotal"), data.money(data.subtotal));
    if (data.discount_total > 0) leftRight(i18n.t("common.labels.discount"), `-${data.money(data.discount_total)}`);
    if (data.tax_total > 0) leftRight(i18n.t("transactions.taxLabel"), data.money(data.tax_total));
    if (data.shipping_cost > 0) leftRight(i18n.t("transactions.shipping"), data.money(data.shipping_cost));
    emphasize(true);
    leftRight(i18n.t("receipt.total"), data.money(data.grand_total));
    emphasize(false);
    line();
    if (data.payment_method_label) leftRight(i18n.t("receipt.pay"), data.payment_method_label);
    if (data.cash_received != null) leftRight(i18n.t("transactions.paymentMethods.cash"), data.money(data.cash_received));
    if (data.change > 0) leftRight(i18n.t("receipt.change"), data.money(data.change));
    if (data.note) bytes.push(...textBytes(`Cat: ${data.note.slice(0, width * 2)}\n`));
    line();
    center(data.footer || i18n.t("receipt.thankYouExclaim"));
    bytes.push(...textBytes("\n\n"));

    // Cut: GS V 66 0
    bytes.push(GS, 0x56, 0x42, 0x00);
    return new Uint8Array(bytes);
}

function drawerKickBytes(pin = 2) {
    // ESC p m t1 t2 — kick drawer pin 2, ~50ms pulse
    return new Uint8Array([ESC, 0x70, pin === 5 ? 0x01 : 0x00, 0x19, 0xfa]);
}

export async function requestPrinter() {
    if (!navigator.usb) {
        throw new Error(i18n.t("receipt.printerUnsupported"));
    }
    const device = await navigator.usb.requestDevice({
        filters: [],
    });
    try {
        await configurePrinter(device);
        getPrinter.cached = device;
        return device;
    } catch (error) {
        if (device.opened) await device.close();
        throw error;
    }
}

async function configurePrinter(device) {
    await device.open();
    if (device.configuration === null) {
        await device.selectConfiguration(1);
    }

    let interfaceNumber = null;
    let endpointNumber = null;
    const interfaces = device.configuration?.interfaces ?? [];
    const candidates = interfaces.flatMap((iface) =>
        iface.alternates.map((alt) => ({ iface, alt }))
    );
    const candidate =
        candidates.find(({ alt }) => alt.interfaceClass === 7) ||
        candidates.find(({ alt }) => alt.endpoints.some((e) => e.direction === "out"));
    const endpoint = candidate?.alt.endpoints.find((e) => e.direction === "out");
    if (candidate && endpoint) {
        interfaceNumber = candidate.iface.interfaceNumber;
        endpointNumber = endpoint.endpointNumber;
    }
    if (interfaceNumber === null || endpointNumber === null) {
        throw new Error(i18n.t("receipt.printerNoInterface"));
    }
    await device.claimInterface(interfaceNumber);
    device._endpoint = endpointNumber;
}

const getPrinter: (() => Promise<USBDevice | null>) & { cached?: USBDevice } = Object.assign(async function getPrinterImpl() {
    if (getPrinter.cached && getPrinter.cached.opened) {
        return getPrinter.cached;
    }
    // Re-attach to previously granted device
    if (!navigator.usb) throw new Error(i18n.t("receipt.printerUnsupported"));
    const devices = await navigator.usb.getDevices();
    if (devices.length === 0) return null;
    const device = devices[0];
    try {
        await configurePrinter(device);
        getPrinter.cached = device;
        return device;
    } catch (error) {
        if (device.opened) await device.close();
        throw error;
    }
}, {});

/**
 * Print destination resolved from the shared printer settings. Network mode prints
 * server-side (any browser); usb mode uses WebUSB (Chromium only).
 */
let printerMode = "usb";

export function setPrinterMode(mode) {
    printerMode = mode === "network" ? "network" : "usb";
}

export function getPrinterMode() {
    return printerMode;
}

/**
 * POST the receipt to the server-side network printer. Resolves true on success.
 * Throws when the request fails or the printer is unreachable.
 */
async function printViaNetwork(
    routeName: string,
    invoice: string,
    payload?: Record<string, unknown>
) {
    try {
        await axios.post(route(routeName, invoice), payload ?? {}, {
            headers: { Accept: "application/json" },
        });

        return true;
    } catch (error) {
        const axiosError = error as { response?: { data?: { message?: string } } };
        const message =
            axiosError?.response?.data?.message ||
            (error instanceof Error ? error.message : "");

        throw new Error(message || i18n.t("receipt.printerSendFailed"));
    }
}

interface NetworkPrintOptions {
    networkRoute?: string;
    invoice?: string;
    payload?: Record<string, unknown>;
}

export async function printBytes(bytes, options: NetworkPrintOptions = {}) {
    if (printerMode === "network" && options.networkRoute && options.invoice) {
        return printViaNetwork(options.networkRoute, options.invoice, options.payload);
    }

    const device = await getPrinter();
    if (!device) throw new Error(i18n.t("receipt.printerNotConnected"));
    if (!device.opened || !device._endpoint) {
        throw new Error(i18n.t("receipt.printerNotReady"));
    }
    try {
        await device.transferOut(device._endpoint, bytes);
    } catch {
        getPrinter.cached = undefined;
        throw new Error(i18n.t("receipt.printerSendFailed"));
    }
}

export async function printReceipt(data, paperSize, options: NetworkPrintOptions = {}) {
    if (printerMode === "network" && options.networkRoute && options.invoice) {
        return printViaNetwork(options.networkRoute, options.invoice, options.payload);
    }

    await printBytes(buildReceiptBytes(data, paperSize), options);
}

export async function kickDrawer(options: NetworkPrintOptions = {}) {
    if (printerMode === "network" && options.networkRoute && options.invoice) {
        return printViaNetwork(options.networkRoute, options.invoice, options.payload);
    }

    await printBytes(drawerKickBytes());
}

export async function disconnectPrinter() {
    if (getPrinter.cached) {
        try {
            await getPrinter.cached.close();
        } finally {
            getPrinter.cached = undefined;
        }
    }
}

export function hasCachedPrinter() {
    return Boolean(getPrinter.cached?.opened);
}

export { buildReceiptBytes, drawerKickBytes };
