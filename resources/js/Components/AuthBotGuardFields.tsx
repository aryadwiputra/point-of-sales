import Input from "@/Components/UI/Input";
import { useTranslation } from "react-i18next";

export default function AuthBotGuardFields({ botGuard, data, setData }) {
    const { t } = useTranslation();
    if (!botGuard?.enabled) {
        return null;
    }

    const honeypotField = botGuard.honeypot_field || "company_website";
    const tokenField = botGuard.token_field || "bot_guard_token";

    return (
        <div className="hidden" aria-hidden="true">
            <Input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                name={honeypotField}
                aria-label={t("auth.botGuardHoneypot")}
                value={data?.[honeypotField] ?? ""}
                onChange={(event) => setData(honeypotField, event.target.value)}
            />
            <Input
                type="hidden"
                name={tokenField}
                aria-label={t("auth.botGuardToken")}
                value={data?.[tokenField] ?? ""}
                readOnly
            />
        </div>
    );
}
