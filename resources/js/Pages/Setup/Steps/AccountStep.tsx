import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";

export default function AccountStep({ data, errors, setData, t }) {
    return (
        <>
            <div className="p-3 rounded-xl bg-primary-50 dark:bg-primary-950/40 text-sm text-primary-700 dark:text-primary-300">
                {t("setup.account.adminHint")}
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
                <Field
                    label={t("setup.account.name")}
                    error={errors.user_name}
                    required
                >
                    <Input
                        type="text"
                        value={data.user_name}
                        onChange={(e) => setData("user_name", e.target.value)}
                        autoFocus
                    />
                </Field>
                <Field
                    label={t("auth.login.email")}
                    error={errors.user_email}
                    required
                >
                    <Input
                        type="email"
                        value={data.user_email}
                        onChange={(e) => setData("user_email", e.target.value)}
                    />
                </Field>
            </div>
            <Field
                label={t("setup.password")}
                error={errors.password}
                required
                hint={t("setup.passwordHint")}
            >
                <Input
                    type="password"
                    value={data.password}
                    onChange={(e) => setData("password", e.target.value)}
                />
            </Field>
            <div className="grid sm:grid-cols-2 gap-4">
                <Field
                    label={t("setup.account.warehouseCode")}
                    error={errors.warehouse_code}
                    required
                >
                    <Input
                        type="text"
                        value={data.warehouse_code}
                        onChange={(e) =>
                            setData("warehouse_code", e.target.value)
                        }
                        placeholder={t(
                            "setup.account.warehouseCodePlaceholder",
                        )}
                    />
                </Field>
                <Field
                    label={t("setup.account.warehouseName")}
                    error={errors.warehouse_name}
                    required
                >
                    <Input
                        type="text"
                        value={data.warehouse_name}
                        onChange={(e) =>
                            setData("warehouse_name", e.target.value)
                        }
                    />
                </Field>
            </div>
        </>
    );
}