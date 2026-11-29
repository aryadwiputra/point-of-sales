import { IconBarcode } from "@tabler/icons-react";
import Combobox from "@/Components/UI/Combobox";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import Textarea from "@/Components/UI/Textarea";

export default function ProductBasicInfo({
    categories,
    data,
    setData,
    errors,
    selectedCategory,
    onCategoryChange,
    isEdit = false,
}) {
    return (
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
                        onChange={onCategoryChange}
                        displayValue={(option) => option?.name ?? ""}
                        getKey={(option) => option.id}
                        placeholder="Pilih kategori"
                        error={errors.category_id}
                    />
                </div>
                <Field label="Barcode" error={errors.barcode}>
                    <Input
                        type="text"
                        value={data.barcode}
                        onChange={(e) => setData("barcode", e.target.value)}
                        placeholder={
                            isEdit ? "Kode produk" : "Masukkan kode produk"
                        }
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
                        placeholder={isEdit ? "SKU unik" : "Masukkan SKU unik"}
                    />
                </Field>
                <Field label="Nama Produk" error={errors.title}>
                    <Input
                        type="text"
                        value={data.title}
                        onChange={(e) => setData("title", e.target.value)}
                        placeholder={isEdit ? "Nama produk" : "Masukkan nama produk"}
                    />
                </Field>
                <div className="md:col-span-2">
                    <Field label="Deskripsi" error={errors.description}>
                        <Textarea
                            placeholder="Deskripsi produk (opsional)"
                            onChange={(e) =>
                                setData("description", e.target.value)
                            }
                            value={data.description}
                            rows={3}
                        />
                    </Field>
                </div>
            </div>
        </div>
    );
}