import { useState, useRef } from "react";
import { BarcodeLabelGrid } from "./BarcodeLabel";
import {
    IconPrinter,
    IconBarcode,
    IconTruck,
} from "@tabler/icons-react";
import Button from "@/Components/UI/Button";
import Checkbox from "@/Components/UI/Checkbox";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import Label from "@/Components/UI/Label";
import Modal from "@/Components/UI/Modal";
import Select from "@/Components/UI/Select";
import { useTranslation } from "react-i18next";

/**
 * BarcodePrintModal - Modal for printing barcode labels
 */
export default function BarcodePrintModal({
    isOpen,
    onClose,
    products = [],
    singleProduct = null,
}) {
    const { t } = useTranslation();
    const [size, setSize] = useState("70x50");
    const [showPrice, setShowPrice] = useState(true);
    const [showOngkir, setShowOngkir] = useState(false);
    const [ongkirAmount, setOngkirAmount] = useState(0);
    const [copies, setCopies] = useState(1);
    const printRef = useRef(null);

    const productsToPrint = singleProduct ? [singleProduct] : products;

    const handlePrint = () => {
        const printContent = printRef.current;
        if (!printContent) return;

        const printWindow = window.open("", "_blank");
        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>{t("barcode.printBarcode")}</title>
                <style>
                    @page {
                        size: A4;
                        margin: 5mm;
                    }
                    body {
                        font-family: Arial, sans-serif;
                        margin: 0;
                        padding: 0;
                    }
                    .barcode-grid {
                        display: grid;
                        gap: 2mm;
                    }
                    .barcode-label {
                        border: 1px solid #ccc;
                        padding: 2mm;
                        display: flex;
                        flex-direction: column;
                        align-items: center;
                        justify-content: center;
                        page-break-inside: avoid;
                        background: white;
                    }
                </style>
            </head>
            <body>
                ${printContent.innerHTML}
                <script>
                    setTimeout(() => {
                        window.print();
                        window.close();
                    }, 500);
                </script>
            </body>
            </html>
        `);
        printWindow.document.close();
    };

    return (
        <Modal
            open={isOpen}
            onClose={onClose}
            size="3xl"
            title={
                <span className="flex items-center gap-2">
                    <IconBarcode size={24} className="text-primary-500" />{t("barcode.printBarcodeTitle")}<span className="rounded-full bg-primary-100 px-2 py-0.5 text-xs font-medium text-primary-600 dark:bg-primary-900/30 dark:text-primary-400">
                        {productsToPrint.length} produk
                    </span>
                </span>
            }
            footer={
                <>
                    <Button variant="secondary" onClick={onClose}>{t("common.buttons.cancel")}</Button>
                    <Button onClick={handlePrint}>
                        <IconPrinter size={18} />{t("barcode.print")}</Button>
                </>
            }
        >
            <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50 md:grid-cols-4">
                    <Field label={t("barcode.labelSize")}>
                        <Select
                            value={size}
                            onChange={(e) => setSize(e.target.value)}
                        >
                            <option value="50x30">50 x 30 mm</option>
                            <option value="70x50">70 x 50 mm</option>
                            <option value="100x50">100 x 50 mm</option>
                        </Select>
                    </Field>

                    <Field label={t("barcode.copiesPerProduct")}>
                        <Input
                            type="number"
                            min="1"
                            max="100"
                            value={copies}
                            onChange={(e) => setCopies(Number(e.target.value))}
                        />
                    </Field>

                    <div className="flex items-center gap-2">
                        <Checkbox
                            id="showPrice"
                            checked={showPrice}
                            onChange={(e) => setShowPrice(e.target.checked)}
                        />
                        <Label
                            htmlFor="showPrice"
                            className="text-sm text-slate-700 dark:text-slate-300"
                        >
                            Tampilkan Harga
                        </Label>
                    </div>

                    <div className="flex items-center gap-2">
                        <Checkbox
                            id="showOngkir"
                            checked={showOngkir}
                            onChange={(e) => setShowOngkir(e.target.checked)}
                        />
                        <Label
                            htmlFor="showOngkir"
                            className="text-sm text-slate-700 dark:text-slate-300"
                        >
                            Tampilkan Ongkir
                        </Label>
                    </div>
                </div>

                {showOngkir && (
                    <Field
                        label={
                            <span className="inline-flex items-center gap-1">
                                <IconTruck size={14} />
                                Nominal Ongkir
                            </span>
                        }
                        className="w-48"
                    >
                        <Input
                            type="number"
                            min="0"
                            value={ongkirAmount}
                            onChange={(e) => setOngkirAmount(Number(e.target.value))}
                            placeholder={t("barcode.pricePlaceholder")}
                        />
                    </Field>
                )}

                <div className="max-h-[400px] overflow-auto">
                    <p className="mb-3 text-xs text-slate-500">Preview:</p>
                    <div
                        ref={printRef}
                        className="rounded-lg border border-dashed border-slate-300 bg-white p-4"
                    >
                        <BarcodeLabelGrid
                            products={productsToPrint}
                            size={size}
                            showPrice={showPrice}
                            showOngkir={showOngkir}
                            ongkirAmount={ongkirAmount}
                            copies={copies}
                        />
                    </div>
                </div>
            </div>
        </Modal>
    );
}