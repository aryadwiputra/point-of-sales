import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import Textarea from "@/Components/UI/Textarea";

export default function StoreStep({ data, errors, setData, t }) {
    return (
        <>
            <Field
                label={t("setup.store.name")}
                error={errors.store_name}
                required
            >
                <Input
                    type="text"
                    value={data.store_name}
                    onChange={(e) => setData("store_name", e.target.value)}
                    placeholder={t("setup.store.namePlaceholder")}
                    autoFocus
                />
            </Field>
            <Field label={t("setup.store.address")}>
                <Textarea
                    value={data.store_address}
                    onChange={(e) => setData("store_address", e.target.value)}
                    rows={2}
                />
            </Field>
            <div className="grid sm:grid-cols-2 gap-4">
                <Field label={t("setup.store.phone")}>
                    <Input
                        type="text"
                        value={data.store_phone}
                        onChange={(e) => setData("store_phone", e.target.value)}
                    />
                </Field>
                <Field label={t("setup.store.email")}>
                    <Input
                        type="email"
                        value={data.store_email}
                        onChange={(e) => setData("store_email", e.target.value)}
                    />
                </Field>
            </div>
        </>
    );
}