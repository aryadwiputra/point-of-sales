import { useTranslation } from "react-i18next";
import {
    IconBox,
    IconChartArrowsVertical,
    IconChartBar,
    IconChartBarPopular,
    IconChartInfographic,
    IconCirclePlus,
    IconClockHour6,
    IconClipboardCheck,
    IconCreditCard,
    IconCrown,
    IconFileCertificate,
    IconFileDescription,
    IconFolder,
    IconGift,
    IconLayout2,
    IconBuildingStore,
    IconSettings,
    IconShoppingCart,
    IconTable,
    IconUserBolt,
    IconUserShield,
    IconUsers,
    IconUsersPlus,
    IconFileInvoice,
    IconBuildingWarehouse,
IconRulerMeasure,
    IconCurrencyDollar,
    IconWallet,
    IconFileSearch,
    IconTruckDelivery,
    IconTruckReturn,
    IconSpeakerphone,
    IconArrowsLeftRight,
    IconAlertCircle,
    IconListDetails,
    IconBrandWhatsapp,
    IconToolsKitchen2,
    IconWebhook,
} from "@tabler/icons-react";
import hasAnyPermission from "./Permission";
import { usePage } from "@inertiajs/react";

export default function Menu() {
    const { t } = useTranslation();
    const { auth } = usePage().props;
    const checkPermission = (permissions) => hasAnyPermission(permissions, null, auth);

    // define menu navigations
    const menuNavigation = [
        {
            title: t("sidebar.sections.overview"),
            details: [
                {
                    title: t("sidebar.items.dashboard"),
                    href: route("dashboard"),
                    icon: <IconLayout2 size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["dashboard-access"]),
                },
            ],
        },
        {
            title: t("sidebar.sections.masterData"),
            details: [
                {
                    title: t("sidebar.items.categories"),
                    href: route("categories.index"),
                    icon: <IconFolder size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["categories-access"]),
                },
                {
                    title: t("sidebar.items.products"),
                    href: route("products.index"),
                    icon: <IconBox size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["products-access"]),
                },
                {
                    title: t("sidebar.items.customers"),
                    href: route("customers.index"),
                    icon: <IconUsersPlus size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["customers-access"]),
                },
                {
                    title: t("sidebar.items.suppliers"),
                    href: route("suppliers.index"),
                    icon: <IconBuildingWarehouse size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["suppliers-access"]),
                },
            ],
        },
        {
            title: t("sidebar.sections.sales"),
            details: [
                {
                    title: t("sidebar.items.transactions"),
                    href: route("transactions.index"),
                    icon: <IconShoppingCart size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["transactions-access"]),
                },
                {
                    title: t("sidebar.items.transactionHistory"),
                    href: route("transactions.history"),
                    icon: <IconClockHour6 size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["transactions-access"]),
                },
                {
                    title: t("sidebar.items.salesReturns"),
                    href: route("sales-returns.index"),
                    icon: <IconFileCertificate size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["sales-returns-access"]),
                },
                {
                    title: t("sidebar.items.receivables"),
                    href: route("receivables.index"),
                    icon: <IconFileInvoice size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["receivables-access"]),
                },
                {
                    title: t("sidebar.items.agingReminders"),
                    href: route("aging.index"),
                    icon: <IconChartBar size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["receivables-access"]),
                },
            ],
        },
        {
            title: t("sidebar.sections.approval"),
            details: [
                {
                    title: t("sidebar.items.discountApproval"),
                    href: route("discount-approvals.pending"),
                    icon: <IconAlertCircle size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["discounts-approve"]),
                },
                {
                    title: t("sidebar.items.receivableApproval"),
                    href: route("receivable-approvals.pending"),
                    icon: <IconAlertCircle size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["receivables-approve-payments"]),
                },
            ],
        },
        {
            title: t("sidebar.sections.inventory"),
            details: [
                {
                    title: t("sidebar.items.stockOpname"),
                    href: route("stock-opnames.index"),
                    icon: <IconFileDescription size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["stock-opnames-access"]),
                },
                {
                    title: t("sidebar.items.stockMutations"),
                    href: route("stock-mutations.index"),
                    icon: <IconChartArrowsVertical size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["stock-mutations-access"]),
                },
                {
                    title: t("sidebar.items.stockTransfers"),
                    href: route("stock-transfers.index"),
                    icon: <IconArrowsLeftRight size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["stock-transfers-access"]),
                },
            ],
        },
        {
            title: t("sidebar.sections.procurement"),
            details: [
                {
                    title: t("sidebar.items.purchaseOrders"),
                    href: route("purchase-orders.index"),
                    icon: <IconClipboardCheck size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["purchase-orders-access"]),
                },
                {
                    title: t("sidebar.items.goodsReceiving"),
                    href: route("goods-receivings.index"),
                    icon: <IconTruckDelivery size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["goods-receivings-access"]),
                },
                {
                    title: t("sidebar.items.supplierReturns"),
                    href: route("supplier-returns.index"),
                    icon: <IconTruckReturn size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["supplier-returns-access"]),
                },
                {
                    title: t("sidebar.items.supplierPayables"),
                    href: route("payables.index"),
                    icon: <IconCurrencyDollar size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["payables-access"]),
                },
            ],
        },
        {
            title: t("sidebar.sections.crmPricing"),
            details: [
                {
                    title: t("sidebar.items.members"),
                    href: route("members.index"),
                    icon: <IconCrown size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["customers-access"]),
                },
                {
                    title: t("sidebar.items.pricePromos"),
                    href: route("pricing-rules.index"),
                    icon: <IconChartInfographic size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["pricing-rules-access"]),
                },
                {
                    title: t("sidebar.items.customerVouchers"),
                    href: route("customer-vouchers.index"),
                    icon: <IconCreditCard size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["customer-vouchers-access"]),
                },
                {
                    title: t("sidebar.items.customerSegments"),
                    href: route("customer-segments.index"),
                    icon: <IconUsers size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["customer-segments-access"]),
                },
                {
                    title: t("sidebar.items.crmCampaigns"),
                    href: route("crm-campaigns.index"),
                    icon: <IconSpeakerphone size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["crm-campaigns-access"]),
                },
                {
                    title: t("sidebar.items.crmReminders"),
                    href: route("crm-reminders.index"),
                    icon: <IconClockHour6 size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["crm-reminders-access"]),
                },
            ],
        },
        {
            title: t("sidebar.sections.dineIn"),
            details: [
                {
                    title: t("sidebar.items.dineAreas"),
                    href: route("dine-areas.index"),
                    icon: <IconFolder size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["dine-tables-access"]),
                },
                {
                    title: t("sidebar.items.dineTables"),
                    href: route("dine-tables.index"),
                    icon: <IconTable size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["dine-tables-access"]),
                },
                {
                    title: t("sidebar.items.dineOrders"),
                    href: route("dine-orders.index"),
                    icon: <IconToolsKitchen2 size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["dine-orders-access"]),
                },
            ],
        },
        {
            title: t("sidebar.sections.kitchen"),
            details: [
                {
                    title: t("sidebar.items.kitchenBoard"),
                    href: route("kitchen.index"),
                    icon: <IconToolsKitchen2 size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["kitchen-access"]),
                },
                {
                    title: t("sidebar.items.kitchenStations"),
                    href: route("kitchen.stations.index"),
                    icon: <IconSettings size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["kitchen-manage"]),
                },
            ],
        },
        {
            title: t("sidebar.sections.reports"),
            details: [
                {
                    title: t("sidebar.items.salesReport"),
                    href: route("reports.sales.index"),
                    icon: <IconChartArrowsVertical size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["reports-access"]),
                },
                {
                    title: t("sidebar.items.profitReport"),
                    href: route("reports.profits.index"),
                    icon: <IconChartBarPopular size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["profits-access"]),
                },
                {
                    title: t("sidebar.items.advancedInsights"),
                    href: route("reports.insights.index"),
                    icon: <IconChartBar size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["reports-access"]),
                },
            ],
        },
        {
            title: t("sidebar.sections.operations"),
            details: [
                {
                    title: t("sidebar.items.cashierShifts"),
                    href: route("cashier-shifts.index"),
                    icon: <IconWallet size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["cashier-shifts-access"]),
                },
                {
                    title: t("sidebar.items.auditLogs"),
                    href: route("audit-logs.index"),
                    icon: <IconFileSearch size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["audit-logs-access"]),
                },
            ],
        },
        {
            title: t("sidebar.sections.userManagement"),
            details: [
                {
                    title: t("sidebar.items.permissions"),
                    href: route("permissions.index"),
                    icon: <IconUserBolt size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["permissions-access"]),
                },
                {
                    title: t("sidebar.items.roles"),
                    href: route("roles.index"),
                    icon: <IconUserShield size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["roles-access"]),
                },
                {
                    title: t("sidebar.items.users"),
                    icon: <IconUsers size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["users-access"]),
                    subdetails: [
                        {
                            title: t("sidebar.items.usersList"),
                            href: route("users.index"),
                            icon: <IconTable size={20} strokeWidth={1.5} />,
                            permissions: checkPermission(["users-access"]),
                        },
                        {
                            title: t("sidebar.items.usersCreate"),
                            href: route("users.create"),
                            icon: <IconCirclePlus size={20} strokeWidth={1.5} />,
                            permissions: checkPermission(["users-create"]),
                        },
                    ],
                },
            ],
        },
        {
            title: t("sidebar.sections.settings"),
            details: [
                {
                    title: t("sidebar.items.paymentGateway"),
                    href: route("settings.payments.edit"),
                    icon: <IconCreditCard size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["payment-settings-access"]),
                },
                {
                    title: t("sidebar.items.storeProfile"),
                    href: route("settings.store"),
                    icon: <IconBuildingStore size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["dashboard-access"]),
                },
                {
                    title: t("sidebar.items.bankAccounts"),
                    href: route("settings.bank-accounts.index"),
                    icon: <IconCreditCard size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["payment-settings-access"]),
                },
                {
                    title: t("sidebar.items.loyalty"),
                    href: route("settings.loyalty"),
                    icon: <IconGift size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["dashboard-access"]),
                },
                {
                    title: t("sidebar.items.courier"),
                    href: route("settings.courier"),
                    icon: <IconTruckDelivery size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["dashboard-access"]),
                },
                {
                    title: t("sidebar.items.salesTarget"),
                    href: route("settings.target"),
                    icon: <IconChartInfographic size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["dashboard-access"]),
                },
                {
                    title: t("sidebar.items.priceLists"),
                    href: route("price-lists.index"),
                    icon: <IconListDetails size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["price-lists-access"]),
                },
                {
                    title: t("sidebar.items.outletsWarehouses"),
                    href: route("settings.outlets.index"),
                    icon: <IconBuildingStore size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["outlets-access", "warehouses-access"]),
                },
                {
                    title: t("sidebar.items.units"),
                    href: route("settings.units.index"),
                    icon: <IconRulerMeasure size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["units-access"]),
                },
                {
                    title: t("sidebar.items.whatsApp"),
                    href: route("settings.whatsapp"),
                    icon: <IconBrandWhatsapp size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["whatsapp-settings-access"]),
                },
                {
                    title: t("sidebar.items.webhooks"),
                    href: route("settings.webhooks.index"),
                    icon: <IconWebhook size={20} strokeWidth={1.5} />,
                    permissions: checkPermission(["webhooks-access"]),
                },
            ],
        },
    ];

    return menuNavigation;
}
