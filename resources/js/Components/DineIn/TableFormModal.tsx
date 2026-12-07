import Modal from "@/Components/UI/Modal";
import Button from "@/Components/UI/Button";
import Checkbox from "@/Components/UI/Checkbox";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import Select from "@/Components/UI/Select";
import { useTranslation } from "react-i18next";

export default function TableFormModal({
    open,
    onClose,
    editingTable,
    data,
    setData,
    errors,
    processing,
    onSubmit,
    areas,
    gridWidth,
    gridHeight,
}) {
    const { t } = useTranslation();
    return (
        <Modal
            open={open}
            onClose={onClose}
            title={editingTable
                ? t("dineIn.editTableTitle", { name: editingTable.name })
                : t("dineIn.addTable")}
            size="2xl"
        >
            <form onSubmit={onSubmit} className="space-y-4">
                <Field label={t("dineIn.tableName")} error={errors.name} required>
                    <Input
                        value={data.name}
                        onChange={(e) => setData("name", e.target.value)}
                        placeholder={t("dineIn.tableNamePlaceholder")}
                        required
                    />
                </Field>
                <Field label={t("dineIn.area")} error={errors.dine_area_id}>
                    <Select
                        value={data.dine_area_id}
                        onChange={(e) => setData("dine_area_id", e.target.value)}
                    >
                        <option value="">{t("dineIn.noArea")}</option>
                        {areas.map((area) => (
                            <option key={area.id} value={area.id}>
                                {area.name}
                            </option>
                        ))}
                    </Select>
                </Field>
                <div className="grid grid-cols-2 gap-4">
                    <Field label="Kapasitas (org)" error={errors.capacity}>
                        <Input
                            type="number"
                            min="1"
                            value={data.capacity}
                            onChange={(e) => setData("capacity", parseInt(e.target.value) || 1)}
                        />
                    </Field>
                    <Field label={t("dineIn.shape")}>
                        <Select
                            value={data.shape}
                            onChange={(e) => setData("shape", e.target.value)}
                        >
                            <option value="square">{t("dineIn.square")}</option>
                            <option value="circle">{t("dineIn.round")}</option>
                        </Select>
                    </Field>
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <Field label={t("dineIn.posX")} error={errors.pos_x}>
                        <Input
                            type="number"
                            min="0"
                            max={gridWidth - 1}
                            value={data.pos_x}
                            onChange={(e) => setData("pos_x", parseInt(e.target.value) || 0)}
                        />
                    </Field>
                    <Field label={t("dineIn.posY")} error={errors.pos_y}>
                        <Input
                            type="number"
                            min="0"
                            max={gridHeight - 1}
                            value={data.pos_y}
                            onChange={(e) => setData("pos_y", parseInt(e.target.value) || 0)}
                        />
                    </Field>
                </div>
                <label className="flex items-center gap-3 cursor-pointer">
                    <Checkbox
                        checked={data.is_active}
                        onChange={(e) => setData("is_active", e.target.checked)}
                    />
                    <span className="text-sm text-slate-700 dark:text-slate-300">{t("dineIn.tableActiveLabel")}</span>
                </label>
                <div className="flex justify-end gap-3 pt-2">
                    <Button variant="secondary" onClick={onClose}>{t("common.buttons.cancel")}</Button>
                    <Button type="submit" loading={processing}>
                        {editingTable ? t("common.buttons.update") : t("common.buttons.save")}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}