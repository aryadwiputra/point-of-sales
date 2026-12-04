// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render } from "@testing-library/react";
import ProductGrid from "./ProductGrid";

vi.mock("@/Utils/imageUrl", () => ({
    getProductImageUrl: () => "/images/product-placeholder.svg",
}));

const product = {
    id: 1,
    title: "Espresso",
    image: "products/espresso.jpg",
    sell_price: 18000,
    stock: 10,
    track_stock: true,
    category_id: 1,
    units: [],
};

const multiUnitProduct = {
    id: 2,
    title: "Susu Segar",
    image: "products/susu.jpg",
    sell_price: 20000,
    stock: 20,
    track_stock: true,
    category_id: 1,
    units: [{ unit_id: 9, code: "DUS", is_base: false, sell_price: 190000 }],
};

function renderGrid(products = [product], overrides = {}) {
    return render(
        <ProductGrid
            products={products}
            categories={[{ id: 1, name: "Minuman" }]}
            selectedCategory={null}
            onCategoryChange={() => {}}
            searchQuery=""
            onSearchChange={() => {}}
            onAddToCart={() => {}}
            onSelectModifiers={() => {}}
            addingProductId={null}
            {...overrides}
        />
    );
}

describe("ProductGrid card", () => {
    it("kartu tidak memakai tinggi default tombol sehingga tidak gepeng", () => {
        const { container } = renderGrid();
        const image = container.querySelector("img");
        expect(image).not.toBeNull();

        const card = image.closest('[role="button"]');
        expect(card).not.toBeNull();
        expect(card.className).not.toMatch(/\bh-(8|10|11)\b/);

        // Wadah gambar tetap persegi dan mengisi lebar kartu.
        const frame = image.parentElement;
        expect(frame.className).toContain("aspect-square");
        expect(frame.className).toContain("w-full");
    });

    it("seluruh kartu bisa diklik untuk menambah produk", () => {
        const onAddToCart = vi.fn();
        const { container } = renderGrid([product], { onAddToCart });

        fireEvent.click(container.querySelector("h3"));

        expect(onAddToCart).toHaveBeenCalledTimes(1);
        expect(onAddToCart.mock.calls[0][0]).toMatchObject({ id: 1 });
    });

    it("klik pilihan satuan tidak ikut menambah produk", () => {
        const onAddToCart = vi.fn();
        const { container } = renderGrid([multiUnitProduct], { onAddToCart });

        const chip = [...container.querySelectorAll("button")].find(
            (element) => element.textContent === "DUS"
        );
        expect(chip).toBeTruthy();

        fireEvent.click(chip);
        expect(onAddToCart).not.toHaveBeenCalled();
    });

    it("kartu menampilkan harga dan nama produk", () => {
        const { container } = renderGrid();
        expect(container.textContent).toContain("Espresso");
        expect(container.textContent).toContain("18.000");
    });
});
