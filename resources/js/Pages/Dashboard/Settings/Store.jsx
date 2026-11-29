import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, useForm } from "@inertiajs/react";
import Button from "@/Components/UI/Button";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import Textarea from "@/Components/UI/Textarea";
import toast from "react-hot-toast";
import { useState, useEffect } from "react";
import {
    IconBuildingStore,
    IconDeviceFloppy,
    IconPhoto,
    IconReceiptTax,
} from "@tabler/icons-react";

export default function Store({ settings }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        store_name: settings.store_name || "",
        store_logo: null,
        store_address: settings.store_address || "",
        store_phone: settings.store_phone || "",
        store_email: settings.store_email || "",
        store_website: settings.store_website || "",
        store_city: settings.store_city || "",
        store_npwp: settings.store_npwp || "",
        store_nib: settings.store_nib || "",
        tax_default_rate: settings.tax_default_rate || "11.00",
    });

    const [logoPreview, setLogoPreview] = useState(settings.store_logo || null);

    useEffect(() => {
        return () => {
            if (logoPreview && logoPreview.startsWith("blob:")) {
                URL.revokeObjectURL(logoPreview);
            }
        };
    }, [logoPreview]);

    const submit = (e) => {
        e.preventDefault();
        post(route("settings.store.update"), {
            preserveScroll: true,
            onSuccess: () => {
                toast.success("Profil toko disimpan");
                reset("store_logo");
            },
            onError: () => toast.error("Gagal menyimpan profil toko"),
        });
    };

    return (
        <>
            <Head title="Profil Toko" />

            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                        Pengaturan Toko
                    </h1>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Atur identitas toko yang muncul di struk dan laporan.
                    </p>
                </div>

                <form onSubmit={submit} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
                    <div className="flex flex-col lg:flex-row gap-6">
                        {/* Logo */}
                        <div className="lg:w-1/3">
                            <h3 className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-2">
                                <IconPhoto size={18} />
                                Logo Toko
                            </h3>
                            <div className="w-32 h-32 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex items-center justify-center overflow-hidden mb-3">
                                {logoPreview ? (
                                    <img
                                        src={logoPreview.startsWith("http") || logoPreview.startsWith("/storage")
                                            ? logoPreview
                                            : `/storage/${logoPreview}`}
                                        alt="Logo"
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <IconBuildingStore size={36} className="text-slate-300" />
                                )}
                            </div>
                            <Field label="Upload Logo" error={errors.store_logo}>
                                <Input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => {
                                        const file = e.target.files[0];
                                        if (file) {
                                            setData("store_logo", file);
                                            setLogoPreview(URL.createObjectURL(file));
                                        }
                                    }}
                                />
                            </Field>
                        </div>

                        {/* Info */}
                        <div className="lg:flex-1 space-y-4">
                            <Field label="Nama Toko" error={errors.store_name}>
                                <Input
                                    value={data.store_name}
                                    onChange={(e) => setData("store_name", e.target.value)}
                                    placeholder="Nama toko"
                                />
                            </Field>
                            <Field label="Alamat Lengkap" error={errors.store_address}>
                                <Textarea
                                    value={data.store_address}
                                    onChange={(e) => setData("store_address", e.target.value)}
                                    rows={3}
                                />
                            </Field>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <Field label="Kota/Kabupaten" error={errors.store_city}>
                                    <Input
                                        value={data.store_city}
                                        onChange={(e) => setData("store_city", e.target.value)}
                                        placeholder="contoh: Surabaya"
                                    />
                                </Field>
                                <Field label="Nomor Telepon" error={errors.store_phone}>
                                    <Input
                                        value={data.store_phone}
                                        onChange={(e) => setData("store_phone", e.target.value)}
                                        placeholder="0812xxxxxxx"
                                    />
                                </Field>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <Field label="Email" error={errors.store_email}>
                                    <Input
                                        type="email"
                                        value={data.store_email}
                                        onChange={(e) => setData("store_email", e.target.value)}
                                        placeholder="email@toko.com"
                                    />
                                </Field>
                                <Field label="Website / Sosial Media" error={errors.store_website}>
                                    <Input
                                        value={data.store_website}
                                        onChange={(e) => setData("store_website", e.target.value)}
                                        placeholder="https://"
                                    />
                                </Field>
                            </div>
                        </div>
                    </div>

                    {/* Tax & Legal Section */}
                    <div className="border-t border-slate-100 dark:border-slate-800 pt-6">
                        <h2 className="text-lg font-semibold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
                            <IconReceiptTax size={20} className="text-primary-500" />
                            Informasi Pajak & Legal
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Field label="NPWP Toko" error={errors.store_npwp}>
                                <Input
                                    value={data.store_npwp}
                                    onChange={(e) => setData("store_npwp", e.target.value)}
                                    placeholder="XX.XXX.XXX.X-XXX.XXX"
                                />
                            </Field>
                            <Field label="NIB" error={errors.store_nib}>
                                <Input
                                    value={data.store_nib}
                                    onChange={(e) => setData("store_nib", e.target.value)}
                                    placeholder="Nomor Induk Berusaha"
                                />
                            </Field>
                        </div>
                        <div className="mt-4">
                            <Field
                                label="Tarif PPN Default (%)"
                                error={errors.tax_default_rate}
                                hint="Tarif default untuk produk baru. Dapat diubah per produk."
                            >
                                <Input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    max="100"
                                    value={data.tax_default_rate}
                                    onChange={(e) => setData("tax_default_rate", e.target.value)}
                                    placeholder="11.00"
                                />
                            </Field>
                        </div>
                    </div>

                    <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
                        <Button type="submit" disabled={processing} loading={processing}>
                            <IconDeviceFloppy size={18} />
                            {processing ? "Menyimpan..." : "Simpan Profil"}
                        </Button>
                    </div>
                </form>
            </div>
        </>
    );
}

Store.layout = (page) => <DashboardLayout children={page} />;