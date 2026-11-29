import Input from "@/Components/UI/Input";

export default function AuthBotGuardFields({ botGuard, data, setData }) {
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
                aria-label="Bot guard honeypot"
                value={data?.[honeypotField] ?? ""}
                onChange={(event) => setData(honeypotField, event.target.value)}
            />
            <Input
                type="hidden"
                name={tokenField}
                aria-label="Bot guard token"
                value={data?.[tokenField] ?? ""}
                readOnly
            />
        </div>
    );
}
