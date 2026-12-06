import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, Link } from "@inertiajs/react";
import PageHeader from "@/Components/UI/PageHeader";
import ProductForm from "@/Components/Products/ProductForm";
import { IconArrowLeft } from "@tabler/icons-react";

export default function Create({ categories, products, units = [], modifierGroups = [] }) {
    return (
        <>
            <Head title="Tambah Produk" />

            <div className="mb-6">
                <Link
                    href={route("products.index")}
                    className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-primary-600 mb-3"
                >
                    <IconArrowLeft size={16} />
                    Kembali ke Produk
                </Link>
                <PageHeader title="Tambah Produk Baru" />
            </div>

            <ProductForm
                mode="create"
                categories={categories}
                products={products}
                units={units}
                modifierGroups={modifierGroups}
            />
        </>
    );
}

Create.layout = (page) => <DashboardLayout children={page} />;