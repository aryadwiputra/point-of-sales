import i18n from "@/i18n";

const currencyFormatterOptions: Intl.NumberFormatOptions = {
    style: "currency",
    currency: "IDR",
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: 0,
};

const numberFormatters = new Map<string, Intl.NumberFormat>();
const dateFormatters = new Map<string, Intl.DateTimeFormat>();

const dateComponentKeys = [
    "weekday",
    "era",
    "year",
    "month",
    "day",
    "hour",
    "minute",
    "second",
    "timeZoneName",
];

function activeLocale() {
    return i18n.language === "en" ? "en-GB" : "id-ID";
}

function numberFormatter(options: Intl.NumberFormatOptions = {}) {
    const locale = activeLocale();
    const key = `${locale}:${JSON.stringify(options)}`;
    let formatter = numberFormatters.get(key);
    if (!formatter) {
        formatter = new Intl.NumberFormat(locale, options);
        numberFormatters.set(key, formatter);
    }
    return formatter;
}

function dateFormatter(options: Intl.DateTimeFormatOptions) {
    const locale = activeLocale();
    const key = `${locale}:${JSON.stringify(options)}`;
    let formatter = dateFormatters.get(key);
    if (!formatter) {
        formatter = new Intl.DateTimeFormat(locale, options);
        dateFormatters.set(key, formatter);
    }
    return formatter;
}

function resolveDateOptions(
    defaults: Intl.DateTimeFormatOptions,
    options: Intl.DateTimeFormatOptions = {}
) {
    const next = { ...(options || {}) };
    const hasStyle = "dateStyle" in next || "timeStyle" in next;
    const hasComponent = dateComponentKeys.some((key) => key in next);
    const merged = { ...defaults, ...next };

    if (hasStyle) {
        dateComponentKeys.forEach((key) => delete merged[key]);
    }

    if (hasComponent && !hasStyle) {
        delete merged.dateStyle;
        delete merged.timeStyle;
    }

    return merged;
}

function toDate(value) {
    if (!value) return null;
    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
}

export function formatCurrency(value: unknown = 0) {
    return numberFormatter(currencyFormatterOptions).format(Number(value ?? 0));
}

export function formatNumber(
    value: unknown = 0,
    options: Intl.NumberFormatOptions = {}
) {
    return numberFormatter(options).format(Number(value ?? 0));
}

export function formatPercentage(value = 0) {
    return formatNumber(value, {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    });
}

export function formatDate(
    value,
    options: Intl.DateTimeFormatOptions = {}
) {
    const date = toDate(value);
    if (!date) return "-";
    return dateFormatter(
        resolveDateOptions(
            {
                day: "2-digit",
                month: "short",
                year: "numeric",
            },
            options
        )
    ).format(date);
}

export function formatDateTime(
    value,
    options: Intl.DateTimeFormatOptions = {}
) {
    const date = toDate(value);
    if (!date) return "-";
    return dateFormatter(
        resolveDateOptions(
            {
                dateStyle: "full",
                timeStyle: "short",
            },
            options
        )
    ).format(date);
}

export function formatTime(
    value,
    options: Intl.DateTimeFormatOptions = {}
) {
    const date = toDate(value);
    if (!date) return "-";
    return dateFormatter(
        resolveDateOptions(
            {
                hour: "2-digit",
                minute: "2-digit",
            },
            options
        )
    ).format(date);
}
