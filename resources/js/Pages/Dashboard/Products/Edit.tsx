import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, Link } from "@inertiajs/react";
import PageHeader from "@/Components/UI/PageHeader";
import ProductForm from "@/Components/Products/ProductForm";
import { IconArrowLeft } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export default function Edit({
    categories,
    product,
    products = [],
    units = [],
    modifierGroups = [],
    productModifierGroups = [],
    productModifierOverrides = {},
}) {
    const { t } = useTranslation();
    return (
        <>
            <Head title={t("products.editProduct")} />

            <div className="mb-6">
                <Link
                    href={route("products.index")}
                    className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-primary-600 mb-3"
                >
                    <IconArrowLeft size={16} />{t("products.backToProducts")}</Link>
                <PageHeader title={t("products.editProduct")} description={product.title} />
            </div>

            <ProductForm
                mode="edit"
                categories={categories}
                product={product}
                products={products}
                units={units}
                modifierGroups={modifierGroups}
                productModifierGroups={productModifierGroups}
                productModifierOverrides={productModifierOverrides}
            />
        </>
    );
}

Edit.layout = (page) => <DashboardLayout children={page} />;