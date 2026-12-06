import { route as routeFn } from 'ziggy-js';
import type { AxiosStatic } from 'axios';
import type { AgingSummary, NotificationItem, UserEntity, OutletEntity, Id } from './Types';

declare global {
    // eslint-disable-next-line no-var -- Ziggy's global route helper must be a var to land on globalThis.
    var route: typeof routeFn;

    interface Window {
        axios: AxiosStatic;
    }

    // WebUSB (Chromium) — minimal surface used by escpos printing.
    interface USBDevice {
        opened: boolean;
        configuration: USBConfiguration | null;
        _endpoint?: number;
        open(): Promise<void>;
        close(): Promise<void>;
        selectConfiguration(configurationValue: number): Promise<void>;
        selectAlternateInterface(interfaceNumber: number, alternateSetting: number): Promise<void>;
        claimInterface(interfaceNumber: number): Promise<void>;
        releaseInterface(interfaceNumber: number): Promise<void>;
        transferOut(endpointNumber: number, data: ArrayBufferView | ArrayBuffer): Promise<{ status: string; bytesWritten: number }>;
        controlTransferOut(setup: { requestType: number; recipient: number; value: number; index: number }, data?: ArrayBufferView | ArrayBuffer): Promise<void>;
        controlTransferIn(setup: { requestType: number; recipient: number; value: number; index: number }, length: number): Promise<{ data: DataView }>;
    }

    interface USBConfiguration {
        configurationValue: number;
        interfaces: USBInterface[];
    }

    interface USBInterface {
        interfaceNumber: number;
        alternates: USBAlternateInterface[];
    }

    interface USBAlternateInterface {
        alternateSetting: number;
        interfaceClass: number;
        endpoints: USBEndpoint[];
    }

    interface USBEndpoint {
        endpointNumber: number;
        direction: "in" | "out";
        type: "bulk" | "interrupt" | "isochronous";
    }

    interface USB {
        requestDevice(options: { filters: readonly USBDeviceFilter[] }): Promise<USBDevice>;
        getDevices(): Promise<USBDevice[]>;
    }

    interface USBDeviceFilter {
        vendorId?: number;
        productId?: number;
    }

    interface Navigator {
        readonly usb?: USB;
    }
}

declare module '@inertiajs/core' {
    interface PageProps {
        flash?: { success?: string; error?: string; info?: string };
        auth?: {
            user?: UserEntity | null;
            permissions?: Record<string, boolean>;
            super?: boolean;
            completedTours?: string[];
            currentOutlet?: { id: Id; code: string; name: string } | null;
            outlets?: OutletEntity[];
            outletLocked?: boolean;
        };
        locale?: { current?: string; available?: string[]; names?: Record<string, string> };
        appVersion?: string;
        errors?: Record<string, string>;
        security?: {
            warnings?: { key: string; message: string }[];
            publicRegistrationEnabled?: boolean;
            stepUpFreshUntil?: string | null;
        };
        lowStockNotifications?: Record<string, unknown>[];
        expiringBatchNotifications?: Record<string, unknown>[];
        receivableNotifications?: NotificationItem[];
        payableNotifications?: NotificationItem[];
        payableAgingSummary?: AgingSummary | null;
        receivableAgingSummary?: AgingSummary | null;
        activeCashierShift?: {
            id: number;
            status?: string | null;
            opening_cash?: number;
            opened_at?: string | null;
            notes?: string | null;
            warehouse?: { id: number; code: string; name: string } | null;
            user?: { id: number; name: string } | null;
            expected_cash?: number;
            actual_cash?: number;
            cash_sales_total?: number;
            non_cash_sales_total?: number;
            transactions_count?: number;
            sales_returns_count?: number;
            [key: string]: unknown;
        } | null;
        storeProfile?: { name?: string; logo?: string | null; address?: string; phone?: string; email?: string; website?: string; city?: string };
        printerSettings?: Record<string, unknown>;
        pendingApprovalCount?: number;
        pendingDineOrdersCount?: number;
        seo?: {
            title?: string;
            description?: string;
            canonical?: string;
            image?: string;
            imageWidth?: number;
            imageHeight?: number;
            imageAlt?: string;
            ogLocale?: string;
            ogLocaleAlternate?: string;
            locale?: string;
            alternates?: { id?: string; en?: string; 'x-default'?: string };
            schema?: Record<string, unknown>;
        };
    }

    interface PageFlashData {
        success?: string;
        error?: string;
        info?: string;
    }
}

export {};
