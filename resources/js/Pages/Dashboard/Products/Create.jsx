import { useState } from "react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, useForm, usePage, Link } from "@inertiajs/react";
import Button, { IconButton, buttonStyles } from "@/Components/UI/Button";
import Radio from "@/Components/UI/Radio";
import Checkbox from "@/Components/UI/Checkbox";
import Combobox from "@/Components/UI/Combobox";
import Field from "@/Components/UI/Field";
import FieldError from "@/Components/UI/FieldError";
import Input from "@/Components/UI/Input";
import Label from "@/Components/UI/Label";
import Textarea from "@/Components/UI/Textarea";
import ModifierSelector from "@/Components/POS/ModifierSelector";
import toast from "react-hot-toast";
import {
    IconDeviceFloppy,
    IconArrowLeft,
    IconPhoto,
    IconBarcode,
    IconCurrencyDollar,
    IconTrash,
    IconPackages,
    IconRulerMeasure,
} from "@tabler/icons-react";

export default function Create({ categories, products, units = [], modifierGroups = [] }) {
    const { errors } = usePage().props;

    const { data, setData, post, processing, transform } = useForm({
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
        modifier_groups: [],
        modifier_overrides: {},
    });

    const [selectedCategory, setSelectedCategory] = useState(null);
    const [imagePreview, setImagePreview] = useState(null);

    const setSelectedCategoryHandler = (value) => {
        setSelectedCategory(value);
        setData("category_id", value?.id || "");
    };

    const toggleComposite = (checked) => {
        setData("is_composite", checked);
        if (checked) setData("units", []);
    };

    const addUnitRow = () => {
        const firstUnused = units.find(
            (u) => !data.units.some((row) => row.unit_id === u.id)
        );
        if (!firstUnused) return;
        setData("units", [
            ...data.units,
            {
                unit_id: firstUnused.id,
                is_base: data.units.length === 0,
                conversion_factor: data.units.length === 0 ? 1 : "",
                sell_price: "",
                barcode: "",
            },
        ]);
    };

    const updateUnitRow = (index, field, value) => {
        const rows = data.units.map((r, i) =>
            i === index ? { ...r, [field]: value } : r
        );
        if (field === "is_base" && value) {
            rows.forEach((r, i) => {
                if (i !== index) r.is_base = false;
            });
        }
        setData("units", rows);
    };

    const removeUnitRow = (index) => {
        setData("units", data.units.filter((_, i) => i !== index));
    };

    const availableUnits = (selectedIndex) =>
        units.filter(
            (u) =>
                !data.units.some(
                    (r, i) => i !== selectedIndex && r.unit_id === u.id
                )
        );

    const addComponent = () => {
        setData("components", [
            ...data.components,
            { component_product_id: "", qty: 1 },
        ]);
    };

    const updateComponent = (index, field, value) => {
        const components = data.components.map((c, i) =>
            i === index ? { ...c, [field]: value } : c
        );
        setData("components", components);
    };

    const removeComponent = (index) => {
        setData(
            "components",
            data.components.filter((_, i) => i !== index)
        );
    };

    const availableProducts = (selectedIndex) =>
        products.filter(
            (p) =>
                !p.is_composite &&
                !data.components.some(
                    (c, i) =>
                        i !== selectedIndex &&
                        c.component_product_id === p.id
                )
        );

    const estimatedSellPrice = data.is_composite
        ? data.components.reduce((total, c) => {
              const product = products.find(
                  (p) => p.id === Number(c.component_product_id)
              );
              return product
                  ? total + product.sell_price * (Number(c.qty) || 0)
                  : total;
          }, 0)
        : data.sell_price;

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setData("image", file);
            setImagePreview(URL.createObjectURL(file));
        }
    };

    const handleModifierOverride = (modifierId, value) => {
        setData((current) => {
            const next = { ...current.modifier_overrides };

            if (value === "") {
                delete next[modifierId];
            } else {
                next[modifierId] = parseInt(value) || 0;
            }

            return { ...current, modifier_overrides: next };
        });
    };

    // ponytail: zero-out stock/sell_price for composite; collapse if Inertia ever accepts pre-send transforms
    const submitCompositeAware = (e) => {
        e.preventDefault();

        transform((current) => ({
            ...current,
            sell_price: current.is_composite ? 0 : current.sell_price,
            stock: current.is_composite ? 0 : current.stock,
        }));

        post(route("products.store"), {
            onSuccess: () => toast.success("Produk berhasil ditambahkan."),
            onError: () => toast.error("Gagal menambahkan produk."),
        });
    };

    return (
        <>
            <Head title="Tambah Produk" />

            {/* Header */}
            <div className="mb-6">
                <Link
                    href={route("products.index")}
                    className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-primary-600 mb-3"
                >
                    <IconArrowLeft size={16} />
                    Kembali ke Produk
                </Link>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Tambah Produk Baru</h1>
            </div>

            <form onSubmit={submitCompositeAware}>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Left Column - Image */}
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
                            <Field label="Upload Gambar (opsional)" error={errors.image}>
                                <Input
                                    type="file"
                                    onChange={handleImageChange}
                                    accept="image/*"
                                />
                            </Field>
                        </div>
                    </div>

                    {/* Right Column - Form */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* Basic Info */}
                        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
                            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4 flex items-center gap-2">
                                <IconBarcode size={18} />
                                Informasi Dasar
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="md:col-span-2">
                                    <Combobox
                                        label="Kategori"
                                        options={categories}
                                        value={selectedCategory}
                                        onChange={setSelectedCategoryHandler}
                                        displayValue={(option) =>
                                            option?.name ?? ""
                                        }
                                        getKey={(option) => option.id}
                                        placeholder="Pilih kategori"
                                        error={errors.category_id}
                                    />
                                </div>
                                <Field label="Barcode" error={errors.barcode}>
                                    <Input
                                        type="text"
                                        value={data.barcode}
                                        onChange={(e) =>
                                            setData("barcode", e.target.value)
                                        }
                                        placeholder="Masukkan kode produk"
                                    />
                                </Field>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    Opsional untuk menu F&B yang tidak memakai barcode.
                                </p>
                                <Field label="SKU" error={errors.sku}>
                                    <Input
                                        type="text"
                                        value={data.sku}
                                        onChange={(e) => setData("sku", e.target.value)}
                                        placeholder="Masukkan SKU unik"
                                    />
                                </Field>
                                <Field label="Nama Produk" error={errors.title}>
                                    <Input
                                        type="text"
                                        value={data.title}
                                        onChange={(e) =>
                                            setData("title", e.target.value)
                                        }
                                        placeholder="Masukkan nama produk"
                                    />
                                </Field>
                                <div className="md:col-span-2">
                                    <Field
                                        label="Deskripsi"
                                        error={errors.description}
                                    >
                                        <Textarea
                                            placeholder="Deskripsi produk (opsional)"
                                            onChange={(e) =>
                                                setData(
                                                    "description",
                                                    e.target.value
                                                )
                                            }
                                            value={data.description}
                                            rows={3}
                                        />
                                    </Field>
                                </div>
                            </div>
                        </div>

                        {/* Pricing & Stock */}
                        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
                            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4 flex items-center gap-2">
                                <IconCurrencyDollar size={18} />
                                Harga & Stok
                            </h3>
                            <label className="flex items-center gap-2 mb-4 cursor-pointer">
                                <Checkbox
                                    id="is_composite"
                                    checked={data.is_composite}
                                    onChange={(e) =>
                                        toggleComposite(e.target.checked)
                                    }
                                />
                                <span className="text-sm font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1">
                                    <IconPackages size={16} />
                                    Produk Komposit (bundling /
                                    paket)
                                </span>
                            </label>
                            <label className="flex items-start gap-3 cursor-pointer mt-4">
                                <Checkbox
                                    id="track_stock"
                                    checked={data.track_stock}
                                    onChange={(e) => setData("track_stock", e.target.checked)}
                                    className="mt-0.5"
                                />
                                <span>
                                    <span className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                                        Lacak stok
                                    </span>
                                    <span className="block text-xs text-slate-500 dark:text-slate-400">
                                        Matikan untuk menu F&B yang tidak perlu dihitung stoknya.
                                    </span>
                                </span>
                            </label>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <Field label="Harga Beli" error={errors.buy_price}>
                                    <Input
                                        type="number"
                                        value={data.buy_price}
                                        onChange={(e) =>
                                            setData("buy_price", e.target.value)
                                        }
                                        placeholder="0"
                                    />
                                </Field>
                                <Field label="Harga Jual" error={errors.sell_price}>
                                    <Input
                                        type="number"
                                        value={data.is_composite ? "" : data.sell_price}
                                        disabled={data.is_composite}
                                        onChange={(e) =>
                                            setData("sell_price", e.target.value)
                                        }
                                        placeholder={
                                            data.is_composite
                                                ? "Otomatis dari komponen"
                                                : "0"
                                        }
                                    />
                                </Field>
                                <Field label="Stok" error={errors.stock}>
                                    <Input
                                        type="number"
                                        value={data.is_composite ? "" : data.stock}
                                        disabled={data.is_composite || !data.track_stock}
                                        onChange={(e) =>
                                            setData("stock", e.target.value)
                                        }
                                        placeholder={
                                            data.is_composite
                                                ? "Dari stok komponen"
                                                : "0"
                                        }
                                    />
                                </Field>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                                <Field label="Stok Minimum" error={errors.min_stock}>
                                    <Input
                                        type="number"
                                        value={data.min_stock}
                                        onChange={(e) =>
                                            setData("min_stock", e.target.value)
                                        }
                                        placeholder="0"
                                    />
                                </Field>
                                <Field label="Stok Maksimum" error={errors.max_stock}>
                                    <Input
                                        type="number"
                                        value={data.max_stock}
                                        onChange={(e) =>
                                            setData("max_stock", e.target.value)
                                        }
                                        placeholder="0"
                                    />
                                </Field>
                                <p className="sm:col-span-2 text-xs text-slate-500 dark:text-slate-400">
                                    Dipakai untuk reorder point: saat stok
                                    menyentuh minimum, draft purchase order
                                    otomatis dibuat oleh sistem (reorder:generate
                                    harian).
                                </p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                                <div>
                                    <Label id="tax-type-label" className="mb-2 dark:text-slate-300">
                                        Tipe Pajak
                                    </Label>
                                    <div className="flex gap-4" role="radiogroup" aria-labelledby="tax-type-label">
                                        <label className="flex items-center gap-2 text-sm">
                                            <Radio
                                                
                                                name="tax_type"
                                                value="exclusive"
                                                checked={
                                                    data.tax_type ===
                                                    "exclusive"
                                                }
                                                onChange={(e) =>
                                                    setData(
                                                        "tax_type",
                                                        e.target.value
                                                    )
                                                }
                                            />
                                            Exclusive
                                        </label>
                                        <label className="flex items-center gap-2 text-sm">
                                            <Radio
                                                
                                                name="tax_type"
                                                value="inclusive"
                                                checked={
                                                    data.tax_type ===
                                                    "inclusive"
                                                }
                                                onChange={(e) =>
                                                    setData(
                                                        "tax_type",
                                                        e.target.value
                                                    )
                                                }
                                            />
                                            Inclusive
                                        </label>
                                    </div>
                                    {errors.tax_type && (
                                        <p className="text-xs text-danger-500 mt-1">
                                            {errors.tax_type}
                                        </p>
                                    )}
                                </div>
                                <Field label="Persentase Pajak (%)" error={errors.tax_rate}>
                                    <Input
                                        type="number"
                                        value={data.tax_rate}
                                        onChange={(e) =>
                                            setData("tax_rate", e.target.value)
                                        }
                                        placeholder="11"
                                    />
                                </Field>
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

                        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
                            <div className="mb-4">
                                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                                    Modifier
                                </h2>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                    Pilih grup opsi yang tersedia untuk produk ini. Harga khusus menimpa
                                    harga global opsi.
                                </p>
                            </div>

                            <ModifierSelector
                                groups={modifierGroups}
                                selectedGroups={data.modifier_groups}
                                overrides={data.modifier_overrides}
                                onChangeGroups={(groups) => setData("modifier_groups", groups)}
                                onChangeOverride={handleModifierOverride}
                                error={errors.modifier_groups}
                            />
                        </div>

                        {/* Units */}
                        {!data.is_composite && (
                            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                                        <IconRulerMeasure size={18} />
                                        Satuan
                                    </h3>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={addUnitRow}
                                        disabled={
                                            data.units.length >= units.length
                                        }
                                    >
                                        + Tambah Satuan
                                    </Button>
                                </div>
                                {errors.units && (
                                    <p className="text-sm text-danger-600 mb-2">
                                        {errors.units}
                                    </p>
                                )}
                                {data.units.length === 0 && (
                                    <p className="text-sm text-slate-500">
                                        Satuan dasar otomatis dibuat jika tidak
                                        ditambahkan. Tambahkan satuan (box, kg,
                                        dll) untuk penjualan multi-satuan.
                                    </p>
                                )}
                                <div className="space-y-3">
                                    {data.units.map((row, index) => (
                                        <div
                                            key={index}
                                            className="flex items-end gap-3"
                                        >
                                            <div className="flex-1">
                                                <Combobox
                                                    label={`Satuan ${index + 1}`}
                                                    options={availableUnits(
                                                        index
                                                    )}
                                                    value={
                                                        units.find(
                                                            (u) =>
                                                                u.id ===
                                                                row.unit_id
                                                        ) || null
                                                    }
                                                    onChange={(value) =>
                                                        updateUnitRow(
                                                            index,
                                                            "unit_id",
                                                            value?.id ?? ""
                                                        )
                                                    }
                                                    displayValue={(option) =>
                                                        option?.code ?? ""
                                                    }
                                                    getKey={(option) =>
                                                        option.id
                                                    }
                                                    placeholder="Pilih satuan"
                                                    error={
                                                        errors[
                                                            `units.${index}.unit_id`
                                                        ]
                                                    }
                                                />
                                            </div>
                                            <div className="w-36">
                                                <Input
                                                    type="number"
                                                    id={`unit-${index}-conversion-factor`}
                                                    min="0.0001"
                                                    step="0.0001"
                                                    value={
                                                        row.conversion_factor
                                                    }
                                                    onChange={(e) =>
                                                        updateUnitRow(
                                                            index,
                                                            "conversion_factor",
                                                            e.target.value
                                                        )
                                                    }
                                                    placeholder="Konversi"
                                                    disabled={row.is_base}
                                                    aria-label="Konversi satuan"
                                                    invalid={
                                                        Boolean(
                                                            errors[
                                                                `units.${index}.conversion_factor`
                                                            ]
                                                        )
                                                    }
                                                    aria-describedby={
                                                        errors[
                                                            `units.${index}.conversion_factor`
                                                        ]
                                                            ? `unit-${index}-conversion-factor-error`
                                                            : undefined
                                                    }
                                                />
                                                <FieldError id={`unit-${index}-conversion-factor-error`}>
                                                    {
                                                        errors[
                                                            `units.${index}.conversion_factor`
                                                        ]
                                                    }
                                                </FieldError>
                                            </div>
                                            <div className="w-40">
                                                <Input
                                                    type="number"
                                                    id={`unit-${index}-sell-price`}
                                                    min="0"
                                                    value={row.sell_price}
                                                    onChange={(e) =>
                                                        updateUnitRow(
                                                            index,
                                                            "sell_price",
                                                            e.target.value
                                                        )
                                                    }
                                                    placeholder="Harga jual"
                                                    aria-label="Harga jual satuan"
                                                    invalid={
                                                        Boolean(
                                                            errors[
                                                                `units.${index}.sell_price`
                                                            ]
                                                        )
                                                    }
                                                    aria-describedby={
                                                        errors[
                                                            `units.${index}.sell_price`
                                                        ]
                                                            ? `unit-${index}-sell-price-error`
                                                            : undefined
                                                    }
                                                />
                                                <FieldError id={`unit-${index}-sell-price-error`}>
                                                    {
                                                        errors[
                                                            `units.${index}.sell_price`
                                                        ]
                                                    }
                                                </FieldError>
                                            </div>
                                            <div className="w-44">
                                                <Input
                                                    type="text"
                                                    id={`unit-${index}-barcode`}
                                                    value={row.barcode}
                                                    onChange={(e) =>
                                                        updateUnitRow(
                                                            index,
                                                            "barcode",
                                                            e.target.value
                                                        )
                                                    }
                                                    placeholder="Barcode (opsional)"
                                                    aria-label="Barcode satuan"
                                                    invalid={
                                                        Boolean(
                                                            errors[
                                                                `units.${index}.barcode`
                                                            ]
                                                        )
                                                    }
                                                    aria-describedby={
                                                        errors[
                                                            `units.${index}.barcode`
                                                        ]
                                                            ? `unit-${index}-barcode-error`
                                                            : undefined
                                                    }
                                                />
                                                <FieldError id={`unit-${index}-barcode-error`}>
                                                    {
                                                        errors[
                                                            `units.${index}.barcode`
                                                        ]
                                                    }
                                                </FieldError>
                                            </div>
                                            <Label
                                                htmlFor={`unit-${index}-is-base`}
                                                className="!flex items-center gap-1 pb-3 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap"
                                            >
                                                <Checkbox
                                                    id={`unit-${index}-is-base`}
                                                    checked={row.is_base}
                                                    onChange={(e) =>
                                                        updateUnitRow(
                                                            index,
                                                            "is_base",
                                                            e.target.checked
                                                        )
                                                    }
                                                />
                                                Dasar
                                            </Label>
                                            <IconButton
                                                label={`Hapus satuan ${index + 1}`}
                                                variant="ghost"
                                                size="sm"
                                                onClick={() =>
                                                    removeUnitRow(index)
                                                }
                                                className="text-danger-600 hover:bg-danger-50 dark:hover:bg-danger-950/30"
                                            >
                                                <IconTrash size={18} />
                                            </IconButton>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Composite Components */}
                        {data.is_composite && (
                            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                                        <IconPackages size={18} />
                                        Komponen Paket
                                    </h3>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={addComponent}
                                    >
                                        + Tambah Komponen
                                    </Button>
                                </div>
                                {errors.components && (
                                    <p className="text-sm text-danger-600 mb-2">
                                        {errors.components}
                                    </p>
                                )}
                                {data.components.length === 0 && (
                                    <p className="text-sm text-slate-500">
                                        Belum ada komponen. Stok dan harga jual
                                        dihitung otomatis dari komponen.
                                    </p>
                                )}
                                <div className="space-y-3">
                                    {data.components.map((component, index) => (
                                        <div
                                            key={index}
                                            className="flex items-end gap-3"
                                        >
                                            <div className="flex-1">
                                                <Combobox
                                                    label={`Produk komponen ${index + 1}`}
                                                    options={availableProducts(
                                                        index
                                                    )}
                                                    value={
                                                        products.find(
                                                            (p) =>
                                                                p.id ===
                                                                Number(
                                                                    component.component_product_id
                                                                )
                                                        ) || null
                                                    }
                                                    onChange={(value) =>
                                                        updateComponent(
                                                            index,
                                                            "component_product_id",
                                                            value?.id ?? ""
                                                        )
                                                    }
                                                    displayValue={(option) =>
                                                        option?.title ?? ""
                                                    }
                                                    getKey={(option) =>
                                                        option.id
                                                    }
                                                    placeholder="Pilih produk komponen"
                                                    error={
                                                        errors[
                                                            `components.${index}.component_product_id`
                                                        ]
                                                    }
                                                />
                                            </div>
                                            <div className="w-28">
                                                <Input
                                                    type="number"
                                                    id={`component-${index}-qty`}
                                                    min="1"
                                                    value={component.qty}
                                                    onChange={(e) =>
                                                        updateComponent(
                                                            index,
                                                            "qty",
                                                            e.target.value
                                                        )
                                                    }
                                                    placeholder="Qty"
                                                    aria-label="Jumlah komponen"
                                                    invalid={
                                                        Boolean(
                                                            errors[
                                                                `components.${index}.qty`
                                                            ]
                                                        )
                                                    }
                                                    aria-describedby={
                                                        errors[
                                                            `components.${index}.qty`
                                                        ]
                                                            ? `component-${index}-qty-error`
                                                            : undefined
                                                    }
                                                />
                                                <FieldError id={`component-${index}-qty-error`}>
                                                    {
                                                        errors[
                                                            `components.${index}.qty`
                                                        ]
                                                    }
                                                </FieldError>
                                            </div>
                                            <IconButton
                                                label={`Hapus komponen ${index + 1}`}
                                                variant="ghost"
                                                size="sm"
                                                onClick={() =>
                                                    removeComponent(index)
                                                }
                                                className="text-danger-600 hover:bg-danger-50 dark:hover:bg-danger-950/30"
                                            >
                                                <IconTrash size={18} />
                                            </IconButton>
                                        </div>
                                    ))}
                                </div>
                                {data.is_composite && estimatedSellPrice > 0 && (
                                    <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                                        Estimasi harga jual dari komponen:{" "}
                                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                                            Rp{" "}
                                            {estimatedSellPrice.toLocaleString(
                                                "id-ID"
                                            )}
                                        </span>
                                    </p>
                                )}
                            </div>
                        )}

                        {/* Submit */}
                        <div className="flex justify-end gap-3">
                            <Link
                                href={route("products.index")}
                                className={buttonStyles({ variant: "secondary" })}
                            >
                                Batal
                            </Link>
                            <Button type="submit" disabled={processing}>
                                <IconDeviceFloppy size={18} />
                                {processing ? "Menyimpan..." : "Simpan Produk"}
                            </Button>
                        </div>
                    </div>
                </div>
            </form>
        </>
    );
}

Create.layout = (page) => <DashboardLayout children={page} />;
