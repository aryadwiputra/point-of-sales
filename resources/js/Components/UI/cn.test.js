import { describe, expect, it } from "vitest";
import { cn } from "./cn";

describe("cn", () => {
    it("lets later conflicting utilities win", () => {
        expect(cn("bg-white text-slate-700", "bg-slate-800 text-white")).toBe(
            "bg-slate-800 text-white"
        );
    });

    it("keeps unrelated utilities and ignores falsy values", () => {
        expect(cn("px-2", false, undefined, "py-1")).toBe("px-2 py-1");
    });
});