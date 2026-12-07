import SalesReturnForm from "./Form";
import { useTranslation } from "react-i18next";

export default function Create({ transaction }) {
    const { t } = useTranslation();
    return (
        <SalesReturnForm
            title={t("salesReturns.createTitle")}
            transaction={transaction}
            submitRoute={route("sales-returns.store", transaction.id)}
            submitMethod="post"
            canEdit
        />
    );
}

Create.layout = SalesReturnForm.layout;
