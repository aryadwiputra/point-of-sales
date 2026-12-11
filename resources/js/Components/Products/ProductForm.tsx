import { useEffect, useState } from "react";
import { useForm, usePage, Link } from "@inertiajs/react";
import type { NamedEntity, ProductEntity } from "@/Types";
import Button, { buttonStyles } from "@/Components/UI/Button";
import ProductBasicInfo from "@/Components/Products/ProductBasicInfo";
import ProductComponentsSection from "@/Components/Products/ProductComponentsSection";
import ProductImageSection from "@/Components/Products/ProductImageSection";
import ProductModifiersSection from "@/Components/Products/ProductModifiersSection";
import ProductPricingSection from "@/Components/Products/ProductPricingSection";
import ProductUnitsSection from "@/Components/Products/ProductUnitsSection";
import { getProductImageUrl } from "@/Utils/imageUrl";
import toast from "react-hot-toast";
import { IconDeviceFloppy } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

type ProductFormProps = {
    mode?: "create" | "edit";
    categories: NamedEntity[];
    product?: ProductEntity | null;
    products?: ProductEntity[];
    units?: unknown[];
    modifierGroups?: unknown[];
    productModifierGroups?: number[];
    productModifierOverrides?: Record<string, number>;
    children?: React.ReactNode;
};

export type ProductFormData = {
    image: string;
    barcode: string;
    sku: string;
    title: string;
    category_id: string | number;
    description: string;
    buy_price: string | number;
    sell_price: string | number;
    stock: string | number;
    min_stock: string | number;
    max_stock: string | number;
    tax_type: string;
    tax_rate: string | number;
    is_composite: boolean;
    components: { component_product_id: number | string; qty: number }[];
    units: { unit_id: number | string; is_base: boolean; conversion_factor: number; sell_price: string | number; barcode: string }[];
    _method: string;
    track_stock: boolean;
    modifier_groups: number[];
    modifier_overrides: Record<string, number>;
};

export default function ProductForm({
    mode = "create",
    categories,
    product,
    products = [],
    units = [],
    modifierGroups = [],
    productModifierGroups = [],
    productModifierOverrides = {},
}: ProductFormProps) {
    const { t } = useTranslation();
    const isEdit = mode === "edit";
    const { errors, appearance } = usePage().props;
    const isModern = (appearance as { theme?: string } | undefined)?.theme === "modern";
    const productCategoryId = product?.category_id;

    const initialData: ProductFormData = isEdit
        ? {
              image: "",
              barcode: product.barcode,
              sku: product.sku,
              title: product.title,
              category_id: product.category_id,
              description: product.description,
              buy_price: product.buy_price,
              sell_price: product.sell_price,
              min_stock: product.min_stock ?? "",
              max_stock: product.max_stock ?? "",
              tax_type: product.tax_type ?? "exclusive",
              tax_rate: product.tax_rate ?? "11",
              is_composite: product.is_composite ?? false,
              components: (product.components ?? []).map((c) => ({
                  component_product_id: c.id,
                  qty: c.pivot?.qty ?? 1,
              })),
              units: (product.units ?? []).map((u) => ({
                  unit_id: u.id,
                  is_base: !!u.pivot?.is_base,
                  conversion_factor: u.pivot?.conversion_factor ?? 1,
                  sell_price: u.pivot?.sell_price ?? "",
                  barcode: u.pivot?.barcode ?? "",
              })),
              _method: "PUT",
              stock: product.stock ?? "",
              track_stock: product.track_stock ?? true,
              modifier_groups: productModifierGroups || [],
              modifier_overrides: productModifierOverrides || {},
          }
        : {
              image: "",
              barcode: "",
              sku: "",
              title: "",
              category_id: "",
              description: "",
              buy_price: "",
              sell_price: "",
              stock: "",
              min_stock: "",
              max_stock: "",
              tax_type: "exclusive",
              tax_rate: "11",
              is_composite: false,
              components: [],
              units: [],
              track_stock: true,
              _method: "POST",
              modifier_groups: [],
              modifier_overrides: {},
          };

    const { data, setData, post, processing, transform } = useForm(initialData);

    const [selectedCategory, setSelectedCategory] = useState(() =>
        isEdit && productCategoryId
            ? categories.find((cat) => cat.id === productCategoryId) ?? null
            : null
    );
    const [imagePreview, setImagePreview] = useState(() =>
        isEdit && product?.image ? getProductImageUrl(product.image) : null
    );

    useEffect(() => {
        if (productCategoryId) {
            setSelectedCategory(
                categories.find((cat) => cat.id === productCategoryId)
            );
        }
    }, [productCategoryId, categories]);

    const setSelectedCategoryHandler = (value) => {
        setSelectedCategory(value);
        setData("category_id", value?.id || "");
    };

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setData("image", file);
            setImagePreview(URL.createObjectURL(file));
        }
    };

    const submit = (e) => {
        e.preventDefault();

        if (isEdit) {
            if (data.is_composite) {
                setData("sell_price", 0);
            }
            post(route("products.update", product.id), {
                onSuccess: () => toast.success(t("products.updated")),
                onError: () => toast.error(t("products.updateFailed")),
            });
            return;
        }

        transform((current) => ({
            ...current,
            sell_price: current.is_composite ? 0 : current.sell_price,
            stock: current.is_composite ? 0 : current.stock,
        }));

        post(route("products.store"), {
            onSuccess: () => toast.success(t("products.created")),
            onError: () => toast.error(t("products.createFailed")),
        });
    };

    return (
        <form onSubmit={submit}>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {!isModern && <div className="lg:col-span-1">
                    <ProductImageSection
                        imagePreview={imagePreview}
                        label={
                            isEdit ? t("products.changeImage") : t("products.uploadImageOptional")
                        }
                        error={errors.image}
                        onChange={handleImageChange}
                    />
                </div>}

                <div className={isModern ? "lg:col-span-3 space-y-6" : "lg:col-span-2 space-y-6"}>
                    <ProductBasicInfo
                        categories={categories}
                        data={data}
                        setData={setData}
                        errors={errors}
                        selectedCategory={selectedCategory}
                        onCategoryChange={setSelectedCategoryHandler}
                        isEdit={isEdit}
                    />

                    {isEdit ? (
                        <>
                            {!data.is_composite && (
                                <ProductUnitsSection
                                    data={data}
                                    setData={setData}
                                    units={units}
                                    errors={errors}
                                />
                            )}
                            <ProductPricingSection
                                data={data}
                                setData={setData}
                                errors={errors}
                                product={product}
                                isEdit
                            >
                                {data.is_composite && (
                                    <ProductComponentsSection
                                        data={data}
                                        setData={setData}
                                        products={products}
                                        errors={errors}
                                        product={product}
                                        embedded
                                    />
                                )}
                            </ProductPricingSection>
                            <ProductModifiersSection
                                modifierGroups={modifierGroups}
                                data={data}
                                setData={setData}
                                errors={errors}
                            />
                        </>
                    ) : (
                        <>
                            <ProductPricingSection
                                data={data}
                                setData={setData}
                                errors={errors}
                            />
                            <ProductModifiersSection
                                modifierGroups={modifierGroups}
                                data={data}
                                setData={setData}
                                errors={errors}
                            />
                            {!data.is_composite && (
                                <ProductUnitsSection
                                    data={data}
                                    setData={setData}
                                    units={units}
                                    errors={errors}
                                />
                            )}
                            {data.is_composite && (
                                <ProductComponentsSection
                                    data={data}
                                    setData={setData}
                                    products={products}
                                    errors={errors}
                                />
                            )}
                        </>
                    )}

                    {isModern && (
                        <div className="product-form-modern-image">
                            <ProductImageSection
                                imagePreview={imagePreview}
                                label={isEdit ? t("products.changeImage") : t("products.uploadImageOptional")}
                                error={errors.image}
                                onChange={handleImageChange}
                            />
                        </div>
                    )}

                    <div className="flex justify-end gap-3">
                        <Link
                            href={route("products.index")}
                            className={buttonStyles({ variant: "secondary" })}
                        >
                            {t("common.buttons.cancel")}
                        </Link>
                        <Button type="submit" disabled={processing}>
                            <IconDeviceFloppy size={18} />
                            {processing
                                ? t("common.buttons.saving")
                                : isEdit
                                  ? t("common.buttons.saveChanges")
                                  : t("products.saveProduct")}
                        </Button>
                    </div>
                </div>
            </div>
        </form>
    );
}