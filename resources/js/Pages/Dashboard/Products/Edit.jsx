import React, { useEffect, useState } from "react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, useForm, usePage, Link, router } from "@inertiajs/react";
import Input from "@/Components/Dashboard/Input";
import Textarea from "@/Components/Dashboard/TextArea";
import InputSelect from "@/Components/Dashboard/InputSelect";
import toast from "react-hot-toast";
import {
    IconPackage,
    IconDeviceFloppy,
    IconArrowLeft,
    IconPhoto,
    IconBarcode,
    IconCurrencyDollar,
} from "@tabler/icons-react";
import { getProductImageUrl } from "@/Utils/imageUrl";

export default function Edit({ categories, product, warehouses = [] }) {
    const { errors } = usePage().props;

    const { data, setData, post, processing } = useForm({
        image: "",
        barcode: product.barcode,
        sku: product.sku,
        title: product.title,
        category_id: product.category_id,
        description: product.description,
        buy_price: product.buy_price,
        sell_price: product.sell_price,
        _method: "PUT",
    });

    const [selectedCategory, setSelectedCategory] = useState(null);
    const [imagePreview, setImagePreview] = useState(
        product.image ? getProductImageUrl(product.image) : null
    );

    useEffect(() => {
        if (product.category_id) {
            setSelectedCategory(
                categories.find((cat) => cat.id === product.category_id)
            );
        }
    }, [product.category_id]);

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
        post(route("products.update", product.id), {
            onSuccess: () => toast.success("Produk berhasil diperbarui"),
            onError: () => toast.error("Gagal memperbarui produk"),
        });
    };

    const [galleryFiles, setGalleryFiles] = useState([]);
    const [variantForm, setVariantForm] = useState({
        sku: "",
        option_name: "Size",
        option_value: "",
        buy_price: product.buy_price ?? 0,
        sell_price: product.sell_price ?? 0,
        stock: 0,
        warehouse_id: warehouses[0]?.id ?? "",
    });

    const handleGalleryUpload = (e) => {
        e.preventDefault();
        if (!galleryFiles.length) return;
        router.post(
            route("products.gallery.store", product.id),
            { images: galleryFiles },
            {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => {
                    toast.success("Galeri produk diperbarui");
                    setGalleryFiles([]);
                },
                onError: () => toast.error("Gagal mengunggah galeri"),
            }
        );
    };

    const handleSetPrimaryImage = (imageId) => {
        const orderedIds = (product.images || []).map((img) => img.id);
        if (!orderedIds.length) return;
        router.patch(
            route("products.gallery.reorder", product.id),
            { ordered_ids: orderedIds, primary_image_id: imageId },
            { preserveScroll: true, onSuccess: () => toast.success("Gambar utama diperbarui") }
        );
    };

    const handleDeleteGalleryImage = (imageId) => {
        router.delete(route("products.gallery.destroy", [product.id, imageId]), {
            preserveScroll: true,
            onSuccess: () => toast.success("Gambar dihapus"),
        });
    };

    const handleCreateVariant = (e) => {
        e.preventDefault();
        router.post(
            route("products.variants.store", product.id),
            {
                sku: variantForm.sku,
                options: { [variantForm.option_name]: variantForm.option_value },
                buy_price: Number(variantForm.buy_price || 0),
                sell_price: Number(variantForm.sell_price || 0),
                stock: Number(variantForm.stock || 0),
                warehouse_id: variantForm.warehouse_id || null,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success("Varian ditambahkan");
                    setVariantForm((prev) => ({ ...prev, sku: "", option_value: "", stock: 0 }));
                },
                onError: () => toast.error("Gagal menambahkan varian"),
            }
        );
    };

    const handleArchiveVariant = (variantId) => {
        router.patch(route("products.variants.archive", [product.id, variantId]), {}, {
            preserveScroll: true,
            onSuccess: () => toast.success("Varian diarsipkan"),
        });
    };

    return (
        <>
            <Head title="Edit Produk" />

            <div className="mb-6">
                <Link
                    href={route("products.index")}
                    className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-primary-600 mb-3"
                >
                    <IconArrowLeft size={16} />
                    Kembali ke Produk
                </Link>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <IconPackage size={28} className="text-primary-500" />
                    Edit Produk
                </h1>
                <p className="text-sm text-slate-500 mt-1">{product.title}</p>
            </div>

            <form onSubmit={submit}>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Left - Image */}
                    <div className="lg:col-span-1">
                        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
                            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4 flex items-center gap-2">
                                <IconPhoto size={18} />
                                Gambar Produk
                            </h3>
                            <div className="aspect-square rounded-xl bg-slate-100 dark:bg-slate-800 border-2 border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center overflow-hidden mb-4">
                                {imagePreview ? (
                                    <img
                                        src={imagePreview}
                                        alt="Preview"
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <div className="text-center p-6">
                                        <IconPhoto
                                            size={48}
                                            className="mx-auto text-slate-400 mb-2"
                                        />
                                        <p className="text-sm text-slate-500">
                                            Belum ada gambar
                                        </p>
                                    </div>
                                )}
                            </div>
                            <Input
                                type="file"
                                label="Ganti Gambar"
                                onChange={handleImageChange}
                                errors={errors.image}
                                accept="image/*"
                            />
                        </div>
                    </div>

                    {/* Right - Form */}
                    <div className="lg:col-span-2 space-y-6">
                        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
                            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4 flex items-center gap-2">
                                <IconBarcode size={18} />
                                Informasi Dasar
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="md:col-span-2">
                                    <InputSelect
                                        label="Kategori"
                                        data={categories}
                                        selected={selectedCategory}
                                        setSelected={setSelectedCategoryHandler}
                                        placeholder="Pilih kategori"
                                        errors={errors.category_id}
                                        searchable={true}
                                        displayKey="name"
                                    />
                                </div>
                                <Input
                                    type="text"
                                    label="Barcode"
                                    value={data.barcode}
                                    onChange={(e) =>
                                        setData("barcode", e.target.value)
                                    }
                                    errors={errors.barcode}
                                    placeholder="Kode produk"
                                />
                                <Input
                                    type="text"
                                    label="SKU"
                                    value={data.sku}
                                    onChange={(e) => setData("sku", e.target.value)}
                                    errors={errors.sku}
                                    placeholder="SKU unik"
                                />
                                <Input
                                    type="text"
                                    label="Nama Produk"
                                    value={data.title}
                                    onChange={(e) =>
                                        setData("title", e.target.value)
                                    }
                                    errors={errors.title}
                                    placeholder="Nama produk"
                                />
                                <div className="md:col-span-2">
                                    <Textarea
                                        label="Deskripsi"
                                        placeholder="Deskripsi produk"
                                        errors={errors.description}
                                        onChange={(e) =>
                                            setData(
                                                "description",
                                                e.target.value
                                            )
                                        }
                                        value={data.description}
                                        rows={3}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
                            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4 flex items-center gap-2">
                                <IconCurrencyDollar size={18} />
                                Harga Produk
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <Input
                                    type="number"
                                    label="Harga Beli"
                                    value={data.buy_price}
                                    onChange={(e) =>
                                        setData("buy_price", e.target.value)
                                    }
                                    errors={errors.buy_price}
                                    placeholder="0"
                                />
                                <Input
                                    type="number"
                                    label="Harga Jual"
                                    value={data.sell_price}
                                    onChange={(e) =>
                                        setData("sell_price", e.target.value)
                                    }
                                    errors={errors.sell_price}
                                    placeholder="0"
                                />
                            </div>

                            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-800">
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    Stok Saat Ini
                                </p>
                                <p className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-100">
                                    {product.stock}
                                </p>
                                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                    Perubahan stok dilakukan melalui transaksi atau stock opname.
                                </p>
                            </div>

                            {/* Profit Estimation */}
                            {data.buy_price > 0 && data.sell_price > 0 && (
                                <div className="mt-4 p-4 rounded-xl bg-success-50 dark:bg-success-950/30 border border-success-200 dark:border-success-900">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-sm text-success-700 dark:text-success-400 font-medium">
                                                Estimasi Profit per Item
                                            </p>
                                            <p className="text-2xl font-bold text-success-600 dark:text-success-500 mt-1">
                                                + Rp{" "}
                                                {(
                                                    data.sell_price -
                                                    data.buy_price
                                                ).toLocaleString("id-ID")}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-sm text-success-700 dark:text-success-400 font-medium">
                                                Margin
                                            </p>
                                            <p className="text-xl font-bold text-success-600 dark:text-success-500 mt-1">
                                                {(
                                                    ((data.sell_price -
                                                        data.buy_price) /
                                                        data.buy_price) *
                                                    100
                                                ).toFixed(1)}
                                                %
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="flex justify-end gap-3">
                            <Link
                                href={route("products.index")}
                                className="px-6 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium transition-colors"
                            >
                                Batal
                            </Link>
                            <button
                                type="submit"
                                disabled={processing}
                                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-medium transition-colors disabled:opacity-50"
                            >
                                <IconDeviceFloppy size={18} />
                                {processing
                                    ? "Menyimpan..."
                                    : "Simpan Perubahan"}
                            </button>
                        </div>
                    </div>
                </div>
            </form>

            {/* Gallery & Variants Management */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">
                        Galeri Gambar Produk
                    </h2>
                    <form onSubmit={handleGalleryUpload} className="flex flex-wrap items-center gap-3 mb-4">
                        <input
                            type="file"
                            multiple
                            accept="image/*"
                            onChange={(e) => setGalleryFiles(Array.from(e.target.files || []))}
                            className="text-sm text-slate-600 dark:text-slate-300"
                        />
                        <button
                            type="submit"
                            disabled={!galleryFiles.length}
                            className="px-4 py-2 rounded-xl bg-primary-500 hover:bg-primary-600 text-white text-sm font-medium disabled:opacity-50"
                        >
                            Unggah Galeri
                        </button>
                    </form>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {(product.images || []).map((img) => (
                            <div
                                key={img.id}
                                className="rounded-xl border border-slate-200 dark:border-slate-700 p-2 flex flex-col gap-2"
                            >
                                <img
                                    src={img.image_url}
                                    alt={product.title}
                                    className="w-full h-24 object-cover rounded-lg"
                                />
                                <div className="flex items-center justify-between gap-1 text-xs">
                                    {img.is_primary ? (
                                        <span className="px-2 py-0.5 rounded bg-primary-100 text-primary-700 font-medium">
                                            Utama
                                        </span>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => handleSetPrimaryImage(img.id)}
                                            className="text-primary-600 hover:underline"
                                        >
                                            Jadikan Utama
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => handleDeleteGalleryImage(img.id)}
                                        className="text-danger-600 hover:underline"
                                    >
                                        Hapus
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">
                        Varian Produk (SKU & Stok)
                    </h2>
                    <form onSubmit={handleCreateVariant} className="grid grid-cols-2 gap-3 mb-4">
                        <Input
                            type="text"
                            label="SKU Varian"
                            value={variantForm.sku}
                            onChange={(e) => setVariantForm({ ...variantForm, sku: e.target.value })}
                            placeholder="SKU-M"
                        />
                        <Input
                            type="text"
                            label="Opsi (Nama)"
                            value={variantForm.option_name}
                            onChange={(e) => setVariantForm({ ...variantForm, option_name: e.target.value })}
                            placeholder="Size"
                        />
                        <Input
                            type="text"
                            label="Nilai Opsi"
                            value={variantForm.option_value}
                            onChange={(e) => setVariantForm({ ...variantForm, option_value: e.target.value })}
                            placeholder="M"
                        />
                        <Input
                            type="number"
                            label="Stok"
                            value={variantForm.stock}
                            onChange={(e) => setVariantForm({ ...variantForm, stock: e.target.value })}
                        />
                        <Input
                            type="number"
                            label="Harga Beli"
                            value={variantForm.buy_price}
                            onChange={(e) => setVariantForm({ ...variantForm, buy_price: e.target.value })}
                        />
                        <Input
                            type="number"
                            label="Harga Jual"
                            value={variantForm.sell_price}
                            onChange={(e) => setVariantForm({ ...variantForm, sell_price: e.target.value })}
                        />
                        <div className="col-span-2 flex justify-end">
                            <button
                                type="submit"
                                className="px-4 py-2 rounded-xl bg-primary-500 hover:bg-primary-600 text-white text-sm font-medium"
                            >
                                Tambah Varian
                            </button>
                        </div>
                    </form>
                    <div className="space-y-2">
                        {(product.variants || []).map((v) => (
                            <div
                                key={v.id}
                                className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm"
                            >
                                <div>
                                    <p className="font-medium text-slate-900 dark:text-white">
                                        {v.option_label} <span className="text-xs text-slate-500">({v.sku})</span>
                                    </p>
                                    <p className="text-xs text-slate-500">
                                        Stok: {v.stock} | Harga: Rp {Number(v.sell_price || 0).toLocaleString("id-ID")}
                                    </p>
                                </div>
                                {v.is_active ? (
                                    <button
                                        type="button"
                                        onClick={() => handleArchiveVariant(v.id)}
                                        className="text-xs text-danger-600 hover:underline"
                                    >
                                        Arsipkan
                                    </button>
                                ) : (
                                    <span className="text-xs text-slate-400">Diarsipkan</span>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </>
    );
}

Edit.layout = (page) => <DashboardLayout children={page} />;
