// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import ProductGrid from "./ProductGrid";

vi.mock("@/Utils/imageUrl", () => ({
    getProductImageUrl: (path) => (path ? `/storage/${path}` : ""),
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

function renderGrid() {
    return render(
        <ProductGrid
            products={[product]}
            categories={[{ id: 1, name: "Minuman" }]}
            selectedCategory={null}
            onCategoryChange={() => {}}
            searchQuery=""
            onSearchChange={() => {}}
            onAddToCart={() => {}}
            onSelectModifiers={() => {}}
            addingProductId={null}
        />
    );
}

describe("ProductGrid card", () => {
    it("gambar produk tidak dikunci tinggi tombol sehingga kartu tidak gepeng", () => {
        const { container } = renderGrid();
        const image = container.querySelector("img");
        expect(image).not.toBeNull();

        const imageButton = image.closest("button");
        expect(imageButton).not.toBeNull();

        // Tombol gambar harus melepas tinggi default Button (h-8/h-10/h-11).
        expect(imageButton.className).not.toMatch(/\bh-(8|10|11)\b/);

        // Wadah gambar tetap persegi dan mengisi lebar kartu.
        const frame = image.parentElement;
        expect(frame.className).toContain("aspect-square");
        expect(frame.className).toContain("w-full");
    });

    it("kartu menampilkan harga dan nama produk", () => {
        const { container } = renderGrid();
        expect(container.textContent).toContain("Espresso");
        expect(container.textContent).toContain("18.000");
    });
});
