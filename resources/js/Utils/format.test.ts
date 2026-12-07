import { afterAll, beforeAll, describe, expect, it } from "vitest";
import i18n from "@/i18n";
import {
    formatCurrency,
    formatDate,
    formatDateTime,
    formatNumber,
    formatPercentage,
    formatTime,
} from "./format";

describe("format utilities (id)", () => {
    it("formats currency as rupiah without decimals", () => {
        expect(formatCurrency(150000)).toContain("150.000");
        expect(formatCurrency(null)).toContain("0");
    });

    it("formats numbers with Indonesian separators", () => {
        expect(formatNumber(1234567)).toBe("1.234.567");
        expect(formatNumber(12.345, { maximumFractionDigits: 2 })).toBe("12,35");
        expect(formatPercentage(12.5)).toBe("12,5");
    });

    it("formats dates and returns a dash for empty values", () => {
        expect(formatDate("2026-11-29")).toBe("29 Nov 2026");
        expect(formatDate(null)).toBe("-");
        expect(formatDate("not-a-date")).toBe("-");
    });

    it("formats date time and time", () => {
        expect(formatDateTime("2026-11-29T14:30:00")).toContain("2026");
        expect(formatTime("2026-11-29T14:30:00")).toMatch(/14[.:]30/);
    });

    it("supports dateStyle without conflicting date components", () => {
        expect(formatDate("2026-11-29", { dateStyle: "medium" })).toContain(
            "2026"
        );
        expect(
            formatDateTime("2026-11-29T14:30:00", {
                dateStyle: "medium",
                timeStyle: "short",
            })
        ).toContain("2026");
    });

    it("supports explicit components without conflicting style options", () => {
        expect(
            formatDateTime("2026-11-29T14:30:00", {
                year: "numeric",
                month: "long",
                day: "numeric",
            })
        ).toContain("2026");
        expect(formatTime("2026-11-29T14:30:00", { hour: "2-digit" })).toMatch(
            /14/
        );
    });
});

describe("format utilities (en)", () => {
    beforeAll(async () => {
        await i18n.changeLanguage("en");
    });

    afterAll(async () => {
        await i18n.changeLanguage("id");
    });

    it("keeps the rupiah symbol with English grouping", () => {
        expect(formatCurrency(150000)).toContain("Rp");
        expect(formatCurrency(150000)).toContain("150,000");
    });

    it("formats numbers with English separators", () => {
        expect(formatNumber(1234567)).toBe("1,234,567");
        expect(formatNumber(12.345, { maximumFractionDigits: 2 })).toBe("12.35");
        expect(formatPercentage(12.5)).toBe("12.5");
    });

    it("formats dates with English month names and 24-hour time", () => {
        expect(formatDate("2026-11-29")).toBe("29 Nov 2026");
        expect(formatDateTime("2026-11-29T14:30:00")).toContain("Sunday");
        expect(formatDateTime("2026-11-29T14:30:00")).toContain("14:30");
        expect(formatTime("2026-11-29T14:30:00")).toBe("14:30");
    });
});
