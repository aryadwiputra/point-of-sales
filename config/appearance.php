<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Account appearance defaults
    |--------------------------------------------------------------------------
    |
    | These values are the server-side source of truth. Unknown or empty stored
    | values fall back to these defaults, so old accounts keep the classic UI.
    |
    */

    'default' => [
        'theme' => 'classic',
        'mode' => 'system',
        'color' => 'indigo',
        'font' => 'inter',
        'density' => 'comfortable',
    ],

    'themes' => ['classic', 'modern'],

    'modes' => ['light', 'dark', 'system'],

    'colors' => ['indigo', 'emerald', 'rose', 'amber', 'cafe'],

    'fonts' => ['inter', 'jakarta', 'system'],

    'densities' => ['comfortable', 'compact'],

    /*
    |--------------------------------------------------------------------------
    | Modern page registry
    |--------------------------------------------------------------------------
    |
    | Controllers keep their logical page name. Only pages listed here are
    | swapped for a dedicated modern implementation when the account opts in.
    | Other pages share their existing components and select the shell by theme.
    |
    */

    'modern_pages' => [
        'Dashboard/Index' => 'Themes/Modern/Pages/Dashboard/Index',
        'Dashboard/Products/Index' => 'Themes/Modern/Pages/Dashboard/Products/Index',
        'Dashboard/Products/Create' => 'Themes/Modern/Pages/Dashboard/Products/Create',
        'Dashboard/Products/Edit' => 'Themes/Modern/Pages/Dashboard/Products/Edit',
        'Dashboard/Categories/Index' => 'Themes/Modern/Pages/Dashboard/Categories/Index',
        'Dashboard/Categories/Create' => 'Themes/Modern/Pages/Dashboard/Categories/Create',
        'Dashboard/Categories/Edit' => 'Themes/Modern/Pages/Dashboard/Categories/Edit',
        'Dashboard/Customers/Index' => 'Themes/Modern/Pages/Dashboard/Customers/Index',
        'Dashboard/Customers/Create' => 'Themes/Modern/Pages/Dashboard/Customers/Create',
        'Dashboard/Customers/Edit' => 'Themes/Modern/Pages/Dashboard/Customers/Edit',
        'Dashboard/Customers/Show' => 'Themes/Modern/Pages/Dashboard/Customers/Show',
        'Dashboard/Suppliers/Index' => 'Themes/Modern/Pages/Dashboard/Suppliers/Index',
        'Dashboard/PricingRules/Index' => 'Themes/Modern/Pages/Dashboard/PricingRules/Index',
        'Dashboard/PricingRules/Create' => 'Themes/Modern/Pages/Dashboard/PricingRules/Create',
        'Dashboard/PricingRules/Edit' => 'Themes/Modern/Pages/Dashboard/PricingRules/Edit',
        'Dashboard/Modifiers/Index' => 'Themes/Modern/Pages/Dashboard/Modifiers/Index',
        'Dashboard/Access' => 'Themes/Modern/Pages/Dashboard/Access',
        'Dashboard/DineIn/Areas/Index' => 'Themes/Modern/Pages/Dashboard/DineIn/Areas/Index',
        'Dashboard/DineIn/Tables/Index' => 'Themes/Modern/Pages/Dashboard/DineIn/Tables/Index',
        'Dashboard/DineIn/Orders/Index' => 'Themes/Modern/Pages/Dashboard/DineIn/Orders/Index',
        'Dashboard/Kitchen/Index' => 'Themes/Modern/Pages/Dashboard/Kitchen/Index',
        'Dashboard/Kitchen/Stations/Index' => 'Themes/Modern/Pages/Dashboard/Kitchen/Stations/Index',
        'Dashboard/Users/Index' => 'Themes/Modern/Pages/Dashboard/Users/Index',
        'Dashboard/Users/Create' => 'Themes/Modern/Pages/Dashboard/Users/Create',
        'Dashboard/Users/Edit' => 'Themes/Modern/Pages/Dashboard/Users/Edit',
        'Dashboard/Roles/Index' => 'Themes/Modern/Pages/Dashboard/Roles/Index',
        'Dashboard/Permissions/Index' => 'Themes/Modern/Pages/Dashboard/Permissions/Index',
        'Dashboard/Reports/Sales' => 'Themes/Modern/Pages/Dashboard/Reports/Sales',
        'Dashboard/Reports/Profit' => 'Themes/Modern/Pages/Dashboard/Reports/Profit',
        'Dashboard/Reports/Insights' => 'Themes/Modern/Pages/Dashboard/Reports/Insights',
        'Dashboard/StockOpnames/Index' => 'Themes/Modern/Pages/Dashboard/StockOpnames/Index',
        'Dashboard/StockOpnames/Create' => 'Themes/Modern/Pages/Dashboard/StockOpnames/Create',
        'Dashboard/StockOpnames/Show' => 'Themes/Modern/Pages/Dashboard/StockOpnames/Show',
        'Dashboard/StockTransfers/Index' => 'Themes/Modern/Pages/Dashboard/StockTransfers/Index',
        'Dashboard/StockTransfers/Create' => 'Themes/Modern/Pages/Dashboard/StockTransfers/Create',
        'Dashboard/StockTransfers/Show' => 'Themes/Modern/Pages/Dashboard/StockTransfers/Show',
        'Dashboard/StockMutations/Index' => 'Themes/Modern/Pages/Dashboard/StockMutations/Index',
        'Dashboard/GoodsReceivings/Index' => 'Themes/Modern/Pages/Dashboard/GoodsReceivings/Index',
        'Dashboard/GoodsReceivings/Create' => 'Themes/Modern/Pages/Dashboard/GoodsReceivings/Create',
        'Dashboard/GoodsReceivings/Show' => 'Themes/Modern/Pages/Dashboard/GoodsReceivings/Show',
        'Dashboard/PurchaseOrders/Index' => 'Themes/Modern/Pages/Dashboard/PurchaseOrders/Index',
        'Dashboard/PurchaseOrders/Create' => 'Themes/Modern/Pages/Dashboard/PurchaseOrders/Create',
        'Dashboard/PurchaseOrders/Show' => 'Themes/Modern/Pages/Dashboard/PurchaseOrders/Show',
        'Dashboard/SupplierReturns/Index' => 'Themes/Modern/Pages/Dashboard/SupplierReturns/Index',
        'Dashboard/SupplierReturns/Create' => 'Themes/Modern/Pages/Dashboard/SupplierReturns/Create',
        'Dashboard/SupplierReturns/Show' => 'Themes/Modern/Pages/Dashboard/SupplierReturns/Show',
        'Dashboard/Payables/Index' => 'Themes/Modern/Pages/Dashboard/Payables/Index',
        'Dashboard/Payables/Show' => 'Themes/Modern/Pages/Dashboard/Payables/Show',
        'Dashboard/Receivables/Index' => 'Themes/Modern/Pages/Dashboard/Receivables/Index',
        'Dashboard/Receivables/Show' => 'Themes/Modern/Pages/Dashboard/Receivables/Show',
        'Dashboard/ReceivableApprovals' => 'Themes/Modern/Pages/Dashboard/ReceivableApprovals',
        'Dashboard/Aging/Index' => 'Themes/Modern/Pages/Dashboard/Aging/Index',
        'Dashboard/DiscountApprovals' => 'Themes/Modern/Pages/Dashboard/DiscountApprovals',
        'Dashboard/CrmCampaigns/Index' => 'Themes/Modern/Pages/Dashboard/CrmCampaigns/Index',
        'Dashboard/CrmCampaigns/Create' => 'Themes/Modern/Pages/Dashboard/CrmCampaigns/Create',
        'Dashboard/CrmCampaigns/Edit' => 'Themes/Modern/Pages/Dashboard/CrmCampaigns/Edit',
        'Dashboard/CrmCampaigns/Show' => 'Themes/Modern/Pages/Dashboard/CrmCampaigns/Show',
        'Dashboard/CrmReminders/Index' => 'Themes/Modern/Pages/Dashboard/CrmReminders/Index',
        'Dashboard/CustomerSegments/Index' => 'Themes/Modern/Pages/Dashboard/CustomerSegments/Index',
        'Dashboard/CustomerSegments/Create' => 'Themes/Modern/Pages/Dashboard/CustomerSegments/Create',
        'Dashboard/CustomerSegments/Edit' => 'Themes/Modern/Pages/Dashboard/CustomerSegments/Edit',
        'Dashboard/CustomerSegments/Show' => 'Themes/Modern/Pages/Dashboard/CustomerSegments/Show',
        'Dashboard/CustomerVouchers/Index' => 'Themes/Modern/Pages/Dashboard/CustomerVouchers/Index',
        'Dashboard/CustomerVouchers/Create' => 'Themes/Modern/Pages/Dashboard/CustomerVouchers/Create',
        'Dashboard/CustomerVouchers/Edit' => 'Themes/Modern/Pages/Dashboard/CustomerVouchers/Edit',
        'Settings/Appearance' => 'Themes/Modern/Pages/Settings/Appearance',
        'Dashboard/AuditLogs/Index' => 'Themes/Modern/Pages/Dashboard/AuditLogs/Index',
        'Dashboard/AuditLogs/Show' => 'Themes/Modern/Pages/Dashboard/AuditLogs/Show',
        'Dashboard/CashierShifts/Index' => 'Themes/Modern/Pages/Dashboard/CashierShifts/Index',
        'Dashboard/CashierShifts/Show' => 'Themes/Modern/Pages/Dashboard/CashierShifts/Show',
        'Profile/Edit' => 'Themes/Modern/Pages/Profile/Edit',
        'Dashboard/Members/Index' => 'Themes/Modern/Pages/Dashboard/Members/Index',
        'Dashboard/Members/Create' => 'Themes/Modern/Pages/Dashboard/Members/Create',
        'Dashboard/Members/Show' => 'Themes/Modern/Pages/Dashboard/Members/Show',
        'Dashboard/Members/Edit' => 'Themes/Modern/Pages/Dashboard/Members/Edit',
        'Dashboard/SalesReturns/Index' => 'Themes/Modern/Pages/Dashboard/SalesReturns/Index',
        'Dashboard/SalesReturns/Create' => 'Themes/Modern/Pages/Dashboard/SalesReturns/Create',
        'Dashboard/SalesReturns/Show' => 'Themes/Modern/Pages/Dashboard/SalesReturns/Show',
        'Dashboard/Settings/Store' => 'Themes/Modern/Pages/Dashboard/Settings/Store',
        'Dashboard/Settings/Target' => 'Themes/Modern/Pages/Dashboard/Settings/Target',
        'Dashboard/Settings/Payment' => 'Themes/Modern/Pages/Dashboard/Settings/Payment',
        'Dashboard/Settings/Printer' => 'Themes/Modern/Pages/Dashboard/Settings/Printer',
        'Dashboard/Settings/Whatsapp' => 'Themes/Modern/Pages/Dashboard/Settings/Whatsapp',
        'Dashboard/Settings/Loyalty' => 'Themes/Modern/Pages/Dashboard/Settings/Loyalty',
        'Dashboard/Settings/BankAccounts' => 'Themes/Modern/Pages/Dashboard/Settings/BankAccounts',
        'Dashboard/Settings/BankAccountForm' => 'Themes/Modern/Pages/Dashboard/Settings/BankAccountForm',
        'Dashboard/Settings/Units' => 'Themes/Modern/Pages/Dashboard/Settings/Units',
        'Dashboard/Settings/PriceLists' => 'Themes/Modern/Pages/Dashboard/Settings/PriceLists',
        'Dashboard/Settings/PriceListItems' => 'Themes/Modern/Pages/Dashboard/Settings/PriceListItems',
        'Dashboard/Settings/Webhooks' => 'Themes/Modern/Pages/Dashboard/Settings/Webhooks',
        'Dashboard/Settings/Outlets/Index' => 'Themes/Modern/Pages/Dashboard/Settings/Outlets/Index',
    ],

];
