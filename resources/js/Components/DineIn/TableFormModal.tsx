import Modal from "@/Components/UI/Modal";
import Button from "@/Components/UI/Button";
import Checkbox from "@/Components/UI/Checkbox";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import Select from "@/Components/UI/Select";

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
    return (
        <Modal
            open={open}
            onClose={onClose}
            title={editingTable ? `Edit Meja: ${editingTable.name}` : "Tambah Meja"}
            size="2xl"
        >
            <form onSubmit={onSubmit} className="space-y-4">
                <Field label="Nama Meja" error={errors.name} required>
                    <Input
                        value={data.name}
                        onChange={(e) => setData("name", e.target.value)}
                        placeholder="Contoh: M1, Outdoor-1"
                        required
                    />
                </Field>
                <Field label="Area" error={errors.dine_area_id}>
                    <Select
                        value={data.dine_area_id}
                        onChange={(e) => setData("dine_area_id", e.target.value)}
                    >
                        <option value="">Tanpa Area</option>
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
                    <Field label="Bentuk">
                        <Select
                            value={data.shape}
                            onChange={(e) => setData("shape", e.target.value)}
                        >
                            <option value="square">Kotak</option>
                            <option value="circle">Bulat</option>
                        </Select>
                    </Field>
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <Field label="Posisi X" error={errors.pos_x}>
                        <Input
                            type="number"
                            min="0"
                            max={gridWidth - 1}
                            value={data.pos_x}
                            onChange={(e) => setData("pos_x", parseInt(e.target.value) || 0)}
                        />
                    </Field>
                    <Field label="Posisi Y" error={errors.pos_y}>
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
                    <span className="text-sm text-slate-700 dark:text-slate-300">
                        Meja aktif
                    </span>
                </label>
                <div className="flex justify-end gap-3 pt-2">
                    <Button variant="secondary" onClick={onClose}>
                        Batal
                    </Button>
                    <Button type="submit" loading={processing}>
                        {editingTable ? "Perbarui" : "Simpan"}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}