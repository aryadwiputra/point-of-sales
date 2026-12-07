import { afterAll, beforeAll, describe, expect, it } from "vitest";
import i18n from "@/i18n";

describe("translation pluralization", () => {
    beforeAll(async () => {
        await i18n.changeLanguage("en");
    });

    afterAll(async () => {
        await i18n.changeLanguage("id");
    });

    it("uses English singular and plural forms", () => {
        expect(i18n.t("transactions.itemCount", { count: 1 })).toBe("1 item");
        expect(i18n.t("transactions.itemCount", { count: 2 })).toBe("2 items");
        expect(i18n.t("reports.insights.newCustomers", { count: 1 })).toBe(
            "1 new customer"
        );
        expect(i18n.t("receipt.tenderCount", { count: 3 })).toBe("3 tenders");
    });

    it("keeps Indonesian count text invariant", async () => {
        await i18n.changeLanguage("id");
        expect(i18n.t("transactions.itemCount", { count: 1 })).toBe("1 item");
        expect(i18n.t("transactions.itemCount", { count: 2 })).toBe("2 item");
        await i18n.changeLanguage("en");
    });
});
