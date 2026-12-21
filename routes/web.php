<?php

use App\Http\Controllers\Apps\Admin\PermissionController;
use App\Http\Controllers\Apps\Admin\RegionController;
use App\Http\Controllers\Apps\Admin\RoleController;
use App\Http\Controllers\Apps\Admin\UserController;
use App\Http\Controllers\Apps\AgingController;
use App\Http\Controllers\Apps\AppearanceController;
use App\Http\Controllers\Apps\AuditLogController;
use App\Http\Controllers\Apps\BankAccountController;
use App\Http\Controllers\Apps\CashierShiftController;
use App\Http\Controllers\Apps\CategoryController;
use App\Http\Controllers\Apps\CrmCampaignController;
use App\Http\Controllers\Apps\CrmReminderController;
use App\Http\Controllers\Apps\CustomerController;
use App\Http\Controllers\Apps\CustomerSegmentController;
use App\Http\Controllers\Apps\CustomerVoucherController;
use App\Http\Controllers\Apps\DineAreaController;
use App\Http\Controllers\Apps\DineBillController;
use App\Http\Controllers\Apps\DineSessionController;
use App\Http\Controllers\Apps\DineTableController;
use App\Http\Controllers\Apps\DiscountApprovalController;
use App\Http\Controllers\Apps\Documents\DocumentController;
use App\Http\Controllers\Apps\GoodsReceivingController;
use App\Http\Controllers\Apps\ImportExportController;
use App\Http\Controllers\Apps\KitchenController;
use App\Http\Controllers\Apps\KitchenStationController;
use App\Http\Controllers\Apps\MemberController;
use App\Http\Controllers\Apps\ModifierController;
use App\Http\Controllers\Apps\OutletController;
use App\Http\Controllers\Apps\PayableController;
use App\Http\Controllers\Apps\PaymentSettingController;
use App\Http\Controllers\Apps\PriceListController;
use App\Http\Controllers\Apps\PricingRuleController;
use App\Http\Controllers\Apps\ProductController;
use App\Http\Controllers\Apps\PurchaseOrderController;
use App\Http\Controllers\Apps\ReceivableController;
use App\Http\Controllers\Apps\SalesReturnController;
use App\Http\Controllers\Apps\SettingController;
use App\Http\Controllers\Apps\StockMutationController;
use App\Http\Controllers\Apps\StockOpnameController;
use App\Http\Controllers\Apps\StockTransferController;
use App\Http\Controllers\Apps\SupplierController;
use App\Http\Controllers\Apps\SupplierReturnController;
use App\Http\Controllers\Apps\System\ClientErrorController;
use App\Http\Controllers\Apps\System\DashboardController;
use App\Http\Controllers\Apps\System\LanguageController;
use App\Http\Controllers\Apps\System\NotificationController;
use App\Http\Controllers\Apps\System\OutletContextController;
use App\Http\Controllers\Apps\System\ProfileController;
use App\Http\Controllers\Apps\System\TourController;
use App\Http\Controllers\Apps\TransactionController;
use App\Http\Controllers\Apps\UnitController;
use App\Http\Controllers\Apps\WarehouseController;
use App\Http\Controllers\Apps\WebhookEndpointController;
use App\Http\Controllers\Public\DineMenuController;
use App\Http\Controllers\Public\DineOrderController;
use App\Http\Controllers\Public\PublicPortalController;
use App\Http\Controllers\Reports\AdvancedSalesInsightsController;
use App\Http\Controllers\Reports\ProfitReportController;
use App\Http\Controllers\Reports\SalesReportController;
use App\Http\Controllers\Setup\SetupController;
use App\Models\Setting;
use App\Services\GitHubRepositoryService;
use App\Support\Appearance\Appearance;
use App\Support\PublicPageSeo;
use Illuminate\Foundation\Application;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    if (! Setting::getBool('app_setup_completed', false)) {
        return redirect()->route('setup.index');
    }

    return Inertia::render('Welcome', [
        'canLogin' => Route::has('login'),
        'canRegister' => config('security.auth.public_registration'),
        'laravelVersion' => Application::VERSION,
        'phpVersion' => PHP_VERSION,
        'seo' => PublicPageSeo::for('home'),
    ]);
})->name('home');

// First-install setup wizard (locked out once app_setup_completed = true).
// Sebelum instalasi selesai hanya wizard ini yang terbuka — login, register,
// dan landing page publik di-gate oleh `setup.gate` di bawah.
Route::middleware('setup.notinstalled')->group(function () {
    Route::get('/setup', [SetupController::class, 'index'])->name('setup.index');
    Route::post('/setup', [SetupController::class, 'store'])->middleware('throttle:10,1')->name('setup.store');
});

// Pilihan bahasa wizard harus tetap bisa disimpan SETELAH setup selesai
// (di luar gate) agar SetLocale memakai user.locale, bukan default `id`.
Route::post('/setup/language', [SetupController::class, 'setLocale'])->name('setup.language');

// Public marketing pages (open source). Pre-setup semuanya redirect ke
// wizard; setelah selesai baru bisa diakses bebas.
Route::middleware('setup.gate')->group(function () {
    Route::get('/fitur', fn () => Inertia::render('Public/Features', [
        'seo' => PublicPageSeo::for('features'),
    ]))->name('features.index');
    Route::get('/dokumentasi', fn () => Inertia::render('Public/Documentation', [
        'seo' => PublicPageSeo::for('documentation'),
    ]))->name('documentation.index');
    Route::get('/roadmap', fn () => Inertia::render('Public/Roadmap', [
        'latestCommit' => app(GitHubRepositoryService::class)->latestCommit(),
        'seo' => PublicPageSeo::for('roadmap'),
    ]))->name('roadmap.index');
    Route::get('/kontribusi', fn () => Inertia::render('Public/Contributing', [
        'seo' => PublicPageSeo::for('contributing'),
    ]))->name('contributing.index');
});

Route::get('/dashboard/access', function () {
    return Inertia::render(Appearance::page(request()->user(), 'Dashboard/Access'));
})->middleware(['auth'])->name('dashboard.access');

// Beacon error JavaScript dari browser (tanpa CSRF, di-throttle).
Route::post('/client-errors', [ClientErrorController::class, 'store'])
    ->middleware('throttle:30,1')
    ->name('client-errors.store');

// Public share routes (no login, but require the transaction access token)
Route::get('/share/transactions/{invoice}', [DocumentController::class, 'publicInvoice'])
    ->middleware('throttle:10,1')
    ->name('transactions.public');

// Customer portal routes (no login, token-based)
Route::get('/portal/transactions/{invoice}', [PublicPortalController::class, 'showTransaction'])
    ->middleware('throttle:10,1')
    ->name('portal.transaction');
Route::get('/portal/customers/{token}', [PublicPortalController::class, 'showCustomer'])
    ->middleware('throttle:10,1')
    ->name('portal.customer');
Route::post('/portal/receivables/{receivable}/pay', [PublicPortalController::class, 'payReceivable'])
    ->middleware('throttle:5,1')
    ->name('portal.receivable.pay');

// Language switch
Route::post('/language/switch', [LanguageController::class, 'switch'])->name('language.switch');

Route::group(['prefix' => 'dashboard', 'middleware' => ['auth']], function () {
    Route::post('/outlet', [OutletContextController::class, 'switch'])->name('outlet.switch');
    Route::post('/tours/{tour}/complete', [TourController::class, 'complete'])->name('tours.complete');
    Route::post('/tours/reset', [TourController::class, 'reset'])->name('tours.reset');
    Route::get('/appearance', [AppearanceController::class, 'edit'])->name('appearance.edit');
    Route::put('/appearance', [AppearanceController::class, 'update'])->name('appearance.update');
    Route::patch('/appearance/mode', [AppearanceController::class, 'updateMode'])->name('appearance.mode');
    Route::get('/', [DashboardController::class, 'index'])->middleware(['permission:dashboard-access'])->name('dashboard');
    Route::get('/permissions', [PermissionController::class, 'index'])->middleware('permission:permissions-access')->name('permissions.index');
    // roles route
    Route::resource('/roles', RoleController::class)
        ->except(['create', 'edit', 'show'])
        ->middlewareFor('index', 'permission:roles-access')
        ->middlewareFor('store', ['permission:roles-create', 'step_up'])
        ->middlewareFor('update', ['permission:roles-update', 'step_up'])
        ->middlewareFor('destroy', ['permission:roles-delete', 'step_up']);
    // users route
    Route::resource('/users', UserController::class)
        ->except('show')
        ->middlewareFor('index', 'permission:users-access')
        ->middlewareFor(['create', 'store'], 'permission:users-create')
        ->middlewareFor('store', ['permission:users-create', 'step_up'])
        ->middlewareFor(['edit', 'update'], 'permission:users-update')
        ->middlewareFor('update', ['permission:users-update', 'step_up'])
        ->middlewareFor('destroy', ['permission:users-delete', 'step_up']);
    Route::post('/notifications/low-stock/read', [NotificationController::class, 'markLowStockRead'])->name('notifications.stock.read');
    Route::post('/notifications/low-stock/read-all', [NotificationController::class, 'markAllLowStockRead'])->name('notifications.stock.readAll');
    Route::get('/regions/all', [RegionController::class, 'all'])->name('regions.all');
    Route::get('/regions/provinces', [RegionController::class, 'provinces'])->name('regions.provinces');
    Route::get('/regions/regencies', [RegionController::class, 'regencies'])->name('regions.regencies');
    Route::get('/regions/districts', [RegionController::class, 'districts'])->name('regions.districts');
    Route::get('/regions/villages', [RegionController::class, 'villages'])->name('regions.villages');

    Route::resource('categories', CategoryController::class)
        ->middlewareFor(['index', 'show'], 'permission:categories-access')
        ->middlewareFor(['create', 'store'], 'permission:categories-create')
        ->middlewareFor(['edit', 'update'], 'permission:categories-edit')
        ->middlewareFor('destroy', 'permission:categories-delete');
    Route::resource('products', ProductController::class)
        ->middlewareFor(['index', 'show'], 'permission:products-access')
        ->middlewareFor(['create', 'store'], 'permission:products-create')
        ->middlewareFor(['edit', 'update'], 'permission:products-edit')
        ->middlewareFor('destroy', 'permission:products-delete');

    // import/export
    Route::get('/export/products', [ImportExportController::class, 'exportProducts'])->middleware('permission:products-export')->name('export.products');
    Route::get('/export/customers', [ImportExportController::class, 'exportCustomers'])->middleware('permission:customers-export')->name('export.customers');
    Route::get('/export/transactions', [ImportExportController::class, 'exportTransactions'])->middleware('permission:transactions-access')->name('export.transactions');
    Route::get('/export/journal', [ImportExportController::class, 'exportJournal'])->middleware('permission:transactions-access')->name('export.journal');
    Route::post('/import/products', [ImportExportController::class, 'importProducts'])->middleware('permission:products-import')->name('import.products');
    Route::post('/import/customers', [ImportExportController::class, 'importCustomers'])->middleware('permission:customers-import')->name('import.customers');
    Route::get('/import/template/{type}', [ImportExportController::class, 'downloadTemplate'])->name('import.template');
    Route::resource('pricing-rules', PricingRuleController::class)
        ->except(['show'])
        ->middlewareFor('index', 'permission:pricing-rules-access')
        ->middlewareFor(['create', 'store'], 'permission:pricing-rules-create')
        ->middlewareFor(['edit', 'update'], 'permission:pricing-rules-update')
        ->middlewareFor('destroy', 'permission:pricing-rules-delete');
    Route::post('pricing-rules/preview', [PricingRuleController::class, 'preview'])
        ->middleware('permission:pricing-rules-access')
        ->name('pricing-rules.preview');
    Route::get('stock-opnames', [StockOpnameController::class, 'index'])->middleware('permission:stock-opnames-access')->name('stock-opnames.index');
    Route::get('stock-opnames/create', [StockOpnameController::class, 'create'])->middleware('permission:stock-opnames-create')->name('stock-opnames.create');
    Route::post('stock-opnames', [StockOpnameController::class, 'store'])->middleware('permission:stock-opnames-create')->name('stock-opnames.store');
    Route::get('stock-opnames/{stockOpname}', [StockOpnameController::class, 'show'])->middleware('permission:stock-opnames-access')->name('stock-opnames.show');
    Route::patch('stock-opnames/{stockOpname}', [StockOpnameController::class, 'update'])->middleware('permission:stock-opnames-create')->name('stock-opnames.update');
    Route::post('stock-opnames/{stockOpname}/items', [StockOpnameController::class, 'storeItem'])->middleware('permission:stock-opnames-create')->name('stock-opnames.items.store');
    Route::patch('stock-opnames/{stockOpname}/items/{item}', [StockOpnameController::class, 'updateItem'])->middleware('permission:stock-opnames-create')->name('stock-opnames.items.update');
    Route::post('stock-opnames/{stockOpname}/finalize', [StockOpnameController::class, 'finalize'])->middleware('permission:stock-opnames-finalize')->name('stock-opnames.finalize');
    Route::get('stock-mutations', [StockMutationController::class, 'index'])->middleware('permission:stock-mutations-access')->name('stock-mutations.index');
    Route::get('audit-logs', [AuditLogController::class, 'index'])->middleware('permission:audit-logs-access')->name('audit-logs.index');
    Route::get('audit-logs/{auditLog}', [AuditLogController::class, 'show'])->middleware('permission:audit-logs-access')->name('audit-logs.show');
    Route::get('cashier-shifts', [CashierShiftController::class, 'index'])->middleware('permission:cashier-shifts-access')->name('cashier-shifts.index');
    Route::post('cashier-shifts', [CashierShiftController::class, 'store'])->middleware('permission:cashier-shifts-open')->name('cashier-shifts.store');
    Route::get('cashier-shifts/{cashierShift}', [CashierShiftController::class, 'show'])->middleware('permission:cashier-shifts-access')->name('cashier-shifts.show');
    Route::post('cashier-shifts/{cashierShift}/close', [CashierShiftController::class, 'close'])->middleware('permission:cashier-shifts-close')->name('cashier-shifts.close');
    Route::post('cashier-shifts/{cashierShift}/cash-movements', [CashierShiftController::class, 'storeCashMovement'])->middleware('permission:cashier-shifts-access')->name('cashier-shifts.cash-movements.store');
    Route::get('cashier-shifts/{cashierShift}/report/{type}', [CashierShiftController::class, 'printReport'])->middleware('permission:cashier-shifts-access')->name('cashier-shifts.report');
    Route::resource('customers', CustomerController::class)
        ->middlewareFor(['index', 'show'], 'permission:customers-access')
        ->middlewareFor(['create', 'store'], 'permission:customers-create')
        ->middlewareFor(['edit', 'update'], 'permission:customers-edit')
        ->middlewareFor('destroy', 'permission:customers-delete');
    Route::resource('members', MemberController::class)
        ->parameters(['members' => 'member'])
        ->except(['destroy'])
        ->middlewareFor(['index', 'show'], 'permission:customers-access')
        ->middlewareFor(['create', 'store'], 'permission:customers-create')
        ->middlewareFor(['edit', 'update'], 'permission:customers-edit');
    Route::resource('customer-vouchers', CustomerVoucherController::class)
        ->except(['show'])
        ->middlewareFor('index', 'permission:customer-vouchers-access')
        ->middlewareFor(['create', 'store'], 'permission:customer-vouchers-create')
        ->middlewareFor(['edit', 'update'], 'permission:customer-vouchers-update')
        ->middlewareFor('destroy', 'permission:customer-vouchers-delete');
    Route::resource('customer-segments', CustomerSegmentController::class)
        ->middlewareFor(['index', 'show'], 'permission:customer-segments-access')
        ->middlewareFor(['create', 'store'], 'permission:customer-segments-create')
        ->middlewareFor(['edit', 'update'], 'permission:customer-segments-update')
        ->middlewareFor('destroy', 'permission:customer-segments-delete');
    Route::post('customer-segments/{customerSegment}/members', [CustomerSegmentController::class, 'storeMember'])
        ->middleware('permission:customer-segments-update')
        ->name('customer-segments.members.store');
    Route::delete('customer-segments/{customerSegment}/members/{customer}', [CustomerSegmentController::class, 'destroyMember'])
        ->middleware('permission:customer-segments-update')
        ->name('customer-segments.members.destroy');
    Route::resource('crm-campaigns', CrmCampaignController::class)
        ->middlewareFor(['index', 'show'], 'permission:crm-campaigns-access')
        ->middlewareFor(['create', 'store'], 'permission:crm-campaigns-create')
        ->middlewareFor(['edit', 'update'], 'permission:crm-campaigns-update')
        ->middlewareFor('destroy', 'permission:crm-campaigns-delete');
    Route::post('crm-campaigns/{crmCampaign}/process', [CrmCampaignController::class, 'process'])
        ->middleware('permission:crm-campaigns-update')
        ->name('crm-campaigns.process');
    Route::post('crm-campaigns/{crmCampaign}/cancel', [CrmCampaignController::class, 'cancel'])
        ->middleware('permission:crm-campaigns-update')
        ->name('crm-campaigns.cancel');
    Route::post('crm-campaign-logs/{log}/mark-sent', [CrmCampaignController::class, 'markLogSent'])
        ->middleware('permission:crm-campaigns-update')
        ->name('crm-campaign-logs.mark-sent');
    Route::post('crm-campaign-logs/{log}/skip', [CrmCampaignController::class, 'markLogSkipped'])
        ->middleware('permission:crm-campaigns-update')
        ->name('crm-campaign-logs.skip');
    Route::get('crm-reminders', [CrmReminderController::class, 'index'])
        ->middleware('permission:crm-reminders-access')
        ->name('crm-reminders.index');

    // route customer history
    Route::get('/customers/{customer}/history', [CustomerController::class, 'getHistory'])->middleware('permission:transactions-access')->name('customers.history');
    Route::put('/customers/{customer}/segments', [CustomerController::class, 'syncSegments'])->middleware('permission:customers-edit')->name('customers.segments.sync');
    Route::match(['post', 'put'], '/customers/{customer}/upgrade-member', [CustomerController::class, 'upgradeToMember'])
        ->middleware('permission:customers-edit')
        ->name('customers.upgrade-member');

    // route customer store via AJAX (no redirect)
    Route::post('/customers/store-ajax', [CustomerController::class, 'storeAjax'])->middleware('permission:customers-create')->name('customers.storeAjax');

    // route transaction
    Route::get('/transactions', [TransactionController::class, 'index'])->middleware('permission:transactions-access')->name('transactions.index');

    // route transaction searchProduct
    Route::post('/transactions/searchProduct', [TransactionController::class, 'searchProduct'])->middleware(['permission:transactions-access', 'active_shift'])->name('transactions.searchProduct');

    // route transaction addToCart
    Route::post('/transactions/addToCart', [TransactionController::class, 'addToCart'])->middleware(['permission:transactions-access', 'active_shift'])->name('transactions.addToCart');

    // route transaction destroyCart
    Route::delete('/transactions/{cart_id}/destroyCart', [TransactionController::class, 'destroyCart'])->middleware(['permission:transactions-access', 'active_shift'])->name('transactions.destroyCart');

    // route transaction updateCart
    Route::patch('/transactions/{cart_id}/updateCart', [TransactionController::class, 'updateCart'])->middleware(['permission:transactions-access', 'active_shift'])->name('transactions.updateCart');
    Route::post('/transactions/pricing-preview', [TransactionController::class, 'previewPricing'])->middleware(['permission:transactions-access', 'active_shift'])->name('transactions.pricing-preview');

    // route hold transaction
    Route::post('/transactions/hold', [TransactionController::class, 'holdCart'])->middleware(['permission:transactions-access', 'active_shift'])->name('transactions.hold');
    Route::post('/transactions/{holdId}/resume', [TransactionController::class, 'resumeCart'])->middleware(['permission:transactions-access', 'active_shift'])->name('transactions.resume');
    Route::delete('/transactions/{holdId}/clearHold', [TransactionController::class, 'clearHold'])->middleware(['permission:transactions-access', 'active_shift'])->name('transactions.clearHold');
    Route::get('/transactions/held', [TransactionController::class, 'getHeldCarts'])->middleware(['permission:transactions-access', 'active_shift'])->name('transactions.held');

    // route transaction store
    Route::post('/transactions/store', [TransactionController::class, 'store'])->middleware(['permission:transactions-access', 'active_shift'])->name('transactions.store');
    Route::get('/transactions/{invoice}/status', [TransactionController::class, 'status'])->middleware('permission:transactions-access')->name('transactions.status');
    Route::get('/transactions/{invoice}/qr', [TransactionController::class, 'qrisImage'])->middleware('permission:transactions-access')->name('transactions.qr');
    Route::get('/transactions/{invoice}/print', [TransactionController::class, 'print'])->middleware('permission:transactions-access')->name('transactions.print');
    Route::post('/transactions/{invoice}/print/network', [TransactionController::class, 'printNetwork'])->middleware('permission:transactions-access')->name('transactions.print.network');
    Route::get('/transactions/history', [TransactionController::class, 'history'])->middleware('permission:transactions-access')->name('transactions.history');
    Route::post('/transactions/{transaction}/share-campaign', [CrmCampaignController::class, 'shareTransaction'])->middleware('permission:crm-campaigns-create')->name('transactions.share-campaign');
    Route::get('/transactions/history/{transaction}/sales-return/create', [SalesReturnController::class, 'create'])->middleware('permission:sales-returns-create')->name('sales-returns.create');
    Route::post('/transactions/history/{transaction}/sales-return', [SalesReturnController::class, 'store'])->middleware('permission:sales-returns-create')->name('sales-returns.store');
    Route::get('/sales-returns', [SalesReturnController::class, 'index'])->middleware('permission:sales-returns-access')->name('sales-returns.index');
    Route::get('/sales-returns/{salesReturn}', [SalesReturnController::class, 'show'])->middleware('permission:sales-returns-access')->name('sales-returns.show');
    Route::patch('/sales-returns/{salesReturn}', [SalesReturnController::class, 'update'])->middleware('permission:sales-returns-create')->name('sales-returns.update');
    Route::post('/sales-returns/{salesReturn}/complete', [SalesReturnController::class, 'complete'])->middleware('permission:sales-returns-complete')->name('sales-returns.complete');
    // route purchase orders
    Route::get('/purchase-orders', [PurchaseOrderController::class, 'index'])->middleware('permission:purchase-orders-access')->name('purchase-orders.index');
    Route::get('/purchase-orders/create', [PurchaseOrderController::class, 'create'])->middleware('permission:purchase-orders-create')->name('purchase-orders.create');
    Route::post('/purchase-orders', [PurchaseOrderController::class, 'store'])->middleware('permission:purchase-orders-create')->name('purchase-orders.store');
    Route::get('/purchase-orders/{purchaseOrder}', [PurchaseOrderController::class, 'show'])->middleware('permission:purchase-orders-access')->name('purchase-orders.show');
    Route::post('/purchase-orders/{purchaseOrder}/place', [PurchaseOrderController::class, 'placeOrder'])->middleware('permission:purchase-orders-update')->name('purchase-orders.place');
    Route::post('/purchase-orders/{purchaseOrder}/cancel', [PurchaseOrderController::class, 'cancel'])->middleware('permission:purchase-orders-update')->name('purchase-orders.cancel');

    // route goods receivings
    Route::get('/goods-receivings', [GoodsReceivingController::class, 'index'])->middleware('permission:goods-receivings-access')->name('goods-receivings.index');
    Route::get('/goods-receivings/create', [GoodsReceivingController::class, 'create'])->middleware('permission:goods-receivings-create')->name('goods-receivings.create');
    Route::post('/goods-receivings', [GoodsReceivingController::class, 'store'])->middleware('permission:goods-receivings-create')->name('goods-receivings.store');
    Route::get('/goods-receivings/{goodsReceiving}', [GoodsReceivingController::class, 'show'])->middleware('permission:goods-receivings-access')->name('goods-receivings.show');

    // route stock transfers
    Route::get('/stock-transfers', [StockTransferController::class, 'index'])->middleware('permission:stock-transfers-access')->name('stock-transfers.index');
    Route::get('/stock-transfers/create', [StockTransferController::class, 'create'])->middleware('permission:stock-transfers-create')->name('stock-transfers.create');
    Route::post('/stock-transfers', [StockTransferController::class, 'store'])->middleware('permission:stock-transfers-create')->name('stock-transfers.store');
    Route::get('/stock-transfers/{stockTransfer}', [StockTransferController::class, 'show'])->middleware('permission:stock-transfers-access')->name('stock-transfers.show');
    Route::post('/stock-transfers/{stockTransfer}/send', [StockTransferController::class, 'send'])->middleware('permission:stock-transfers-send')->name('stock-transfers.send');
    Route::post('/stock-transfers/{stockTransfer}/receive', [StockTransferController::class, 'receive'])->middleware('permission:stock-transfers-receive')->name('stock-transfers.receive');
    Route::post('/stock-transfers/{stockTransfer}/cancel', [StockTransferController::class, 'cancel'])->middleware('permission:stock-transfers-cancel')->name('stock-transfers.cancel');

    // route supplier returns
    Route::get('/supplier-returns', [SupplierReturnController::class, 'index'])->middleware('permission:supplier-returns-access')->name('supplier-returns.index');
    Route::get('/supplier-returns/create', [SupplierReturnController::class, 'create'])->middleware('permission:supplier-returns-create')->name('supplier-returns.create');
    Route::post('/supplier-returns', [SupplierReturnController::class, 'store'])->middleware('permission:supplier-returns-create')->name('supplier-returns.store');
    Route::get('/supplier-returns/{supplierReturn}', [SupplierReturnController::class, 'show'])->middleware('permission:supplier-returns-access')->name('supplier-returns.show');
    Route::post('/supplier-returns/{supplierReturn}/complete', [SupplierReturnController::class, 'complete'])->middleware('permission:supplier-returns-update')->name('supplier-returns.complete');
    Route::post('/supplier-returns/{supplierReturn}/cancel', [SupplierReturnController::class, 'cancel'])->middleware('permission:supplier-returns-update')->name('supplier-returns.cancel');

    // receivables (nota barang)
    Route::get('/receivables', [ReceivableController::class, 'index'])->middleware('permission:receivables-access')->name('receivables.index');
    Route::get('/receivables/aging', [ReceivableController::class, 'aging'])->middleware('permission:receivables-access')->name('receivables.aging');
    Route::get('/receivables/customer-statement', [ReceivableController::class, 'customerStatement'])->middleware('permission:receivables-access')->name('receivables.customer-statement');
    Route::get('/receivables/{receivable}', [ReceivableController::class, 'show'])->middleware('permission:receivables-access')->name('receivables.show');
    Route::patch('/receivables/{receivable}/collection-notes', [ReceivableController::class, 'updateCollectionNotes'])->middleware('permission:receivables-access')->name('receivables.collection-notes');
    Route::post('/receivables/{receivable}/pay', [ReceivableController::class, 'pay'])->middleware('permission:receivables-pay')->name('receivables.pay');
    Route::post('/receivables/{receivable}/share-campaign', [CrmCampaignController::class, 'shareReceivable'])->middleware('permission:crm-campaigns-create')->name('receivables.share-campaign');
    Route::get('/receivable-approvals', [ReceivableController::class, 'pendingApprovals'])->middleware('permission:receivables-approve-payments')->name('receivable-approvals.pending');
    Route::post('/receivable-approvals/{payment}/approve', [ReceivableController::class, 'approvePayment'])->middleware('permission:receivables-approve-payments')->name('receivable-approvals.approve');
    Route::post('/receivable-approvals/{payment}/deny', [ReceivableController::class, 'denyPayment'])->middleware('permission:receivables-approve-payments')->name('receivable-approvals.deny');
    // suppliers & payables
    Route::get('/suppliers', [SupplierController::class, 'index'])->middleware('permission:suppliers-access')->name('suppliers.index');
    Route::post('/suppliers', [SupplierController::class, 'store'])->middleware('permission:suppliers-access')->name('suppliers.store');
    Route::put('/suppliers/{supplier}', [SupplierController::class, 'update'])->middleware('permission:suppliers-access')->name('suppliers.update');
    Route::delete('/suppliers/{supplier}', [SupplierController::class, 'destroy'])->middleware('permission:suppliers-access')->name('suppliers.destroy');
    Route::get('/payables', [PayableController::class, 'index'])->middleware('permission:payables-access')->name('payables.index');
    Route::post('/payables', [PayableController::class, 'store'])->middleware('permission:payables-access')->name('payables.store');
    Route::get('/payables/supplier-statement', [PayableController::class, 'supplierStatement'])->middleware('permission:payables-access')->name('payables.supplier-statement');
    Route::get('/payables/{payable}', [PayableController::class, 'show'])->middleware('permission:payables-access')->name('payables.show');
    Route::post('/payables/{payable}/pay', [PayableController::class, 'pay'])->middleware('permission:payables-pay')->name('payables.pay');

    // pdf documents
    Route::get('/documents/transactions/{invoice}/pdf/invoice', [DocumentController::class, 'invoice'])->middleware('permission:transactions-access')->name('pdf.transactions.invoice');
    Route::get('/documents/transactions/{invoice}/pdf/receipt/{size?}', [DocumentController::class, 'receipt'])->middleware('permission:transactions-access')->name('pdf.transactions.receipt');
    Route::get('/documents/transactions/{invoice}/print/thermal', [DocumentController::class, 'thermalPrint'])->middleware('permission:transactions-access')->name('pdf.transactions.thermal');
    Route::get('/documents/transactions/{invoice}/pdf/shipping', [DocumentController::class, 'shipping'])->middleware('permission:transactions-access')->name('pdf.transactions.shipping');
    Route::get('/documents/receivables/{receivable}/pdf', [DocumentController::class, 'receivable'])->middleware('permission:receivables-access')->name('pdf.receivables.show');
    Route::get('/documents/payables/{payable}/pdf', [DocumentController::class, 'payable'])->middleware('permission:payables-access')->name('pdf.payables.show');

    Route::get('/settings/payments', [PaymentSettingController::class, 'edit'])->middleware('permission:payment-settings-access')->name('settings.payments.edit');
    Route::put('/settings/payments', [PaymentSettingController::class, 'update'])->middleware(['permission:payment-settings-update', 'step_up'])->name('settings.payments.update');

    // settings target penjualan
    Route::get('/settings/target', [SettingController::class, 'target'])->middleware('permission:dashboard-access')->name('settings.target');
    Route::post('/settings/target', [SettingController::class, 'updateTarget'])->middleware('permission:dashboard-access')->name('settings.target.update');
    Route::get('/settings/store', [SettingController::class, 'storeProfile'])->middleware('permission:dashboard-access')->name('settings.store');
    Route::post('/settings/store', [SettingController::class, 'updateStoreProfile'])->middleware('permission:dashboard-access')->name('settings.store.update');
    Route::get('/settings/printer', [SettingController::class, 'printer'])->middleware('permission:dashboard-access')->name('settings.printer');
    Route::post('/settings/printer', [SettingController::class, 'updatePrinter'])->middleware('permission:dashboard-access')->name('settings.printer.update');
    Route::get('/settings/loyalty', [SettingController::class, 'loyalty'])->middleware('permission:dashboard-access')->name('settings.loyalty');
    Route::post('/settings/loyalty', [SettingController::class, 'updateLoyalty'])->middleware('permission:dashboard-access')->name('settings.loyalty.update');
    Route::get('/settings/courier', [SettingController::class, 'courier'])->middleware('permission:dashboard-access')->name('settings.courier');
    Route::post('/settings/courier', [SettingController::class, 'updateCourier'])->middleware('permission:dashboard-access')->name('settings.courier.update');

    // settings whatsapp
    Route::get('/settings/whatsapp', [SettingController::class, 'whatsapp'])->middleware('permission:whatsapp-settings-access')->name('settings.whatsapp');
    Route::post('/settings/whatsapp', [SettingController::class, 'updateWhatsapp'])->middleware('permission:whatsapp-settings-update')->name('settings.whatsapp.update');
    Route::post('/settings/whatsapp/test', [SettingController::class, 'testWhatsapp'])->middleware('permission:whatsapp-settings-update')->name('settings.whatsapp.test');
    Route::post('/settings/whatsapp/start', [SettingController::class, 'startWhatsapp'])->middleware('permission:whatsapp-settings-update')->name('settings.whatsapp.start');
    Route::get('/settings/whatsapp/status', [SettingController::class, 'whatsappStatus'])->middleware('permission:whatsapp-settings-access')->name('settings.whatsapp.status');
    Route::post('/settings/whatsapp/disconnect', [SettingController::class, 'disconnectWhatsapp'])->middleware('permission:whatsapp-settings-update')->name('settings.whatsapp.disconnect');

    // settings bank accounts
    Route::get('/settings/bank-accounts', [BankAccountController::class, 'index'])->middleware('permission:payment-settings-access')->name('settings.bank-accounts.index');
    Route::get('/settings/bank-accounts/create', [BankAccountController::class, 'create'])->middleware('permission:payment-settings-update')->name('settings.bank-accounts.create');
    Route::post('/settings/bank-accounts', [BankAccountController::class, 'store'])->middleware(['permission:payment-settings-update', 'step_up'])->name('settings.bank-accounts.store');
    Route::get('/settings/bank-accounts/{bankAccount}/edit', [BankAccountController::class, 'edit'])->middleware('permission:payment-settings-update')->name('settings.bank-accounts.edit');
    Route::put('/settings/bank-accounts/{bankAccount}', [BankAccountController::class, 'update'])->middleware(['permission:payment-settings-update', 'step_up'])->name('settings.bank-accounts.update');
    Route::delete('/settings/bank-accounts/{bankAccount}', [BankAccountController::class, 'destroy'])->middleware(['permission:payment-settings-update', 'step_up'])->name('settings.bank-accounts.destroy');
    Route::patch('/settings/bank-accounts/{bankAccount}/toggle', [BankAccountController::class, 'toggleActive'])->middleware(['permission:payment-settings-update', 'step_up'])->name('settings.bank-accounts.toggle');
    Route::post('/settings/bank-accounts/order', [BankAccountController::class, 'updateOrder'])->middleware(['permission:payment-settings-update', 'step_up'])->name('settings.bank-accounts.order');

    // settings price lists
    Route::resource('/settings/price-lists', PriceListController::class)
        ->except(['create', 'edit'])
        ->middlewareFor('index', 'permission:price-lists-access')
        ->middlewareFor('store', ['permission:price-lists-create', 'step_up'])
        ->middlewareFor('update', ['permission:price-lists-update', 'step_up'])
        ->middlewareFor('destroy', ['permission:price-lists-delete', 'step_up']);
    Route::post('/settings/price-lists/{priceList}/items', [PriceListController::class, 'updateItem'])->middleware(['permission:price-lists-update', 'step_up'])->name('price-lists.items.update');
    Route::delete('/settings/price-lists/{priceList}/items/{productId}', [PriceListController::class, 'destroyItem'])->middleware(['permission:price-lists-update', 'step_up'])->name('price-lists.items.destroy');

    // settings warehouses
    Route::resource('/settings/warehouses', WarehouseController::class)
        ->except('show')
        ->names('settings.warehouses')
        ->middlewareFor('index', 'permission:warehouses-access|outlets-access')
        ->middlewareFor('store', 'permission:warehouses-create')
        ->middlewareFor('update', 'permission:warehouses-update')
        ->middlewareFor('destroy', 'permission:warehouses-delete');

    Route::get('/settings/outlets', [OutletController::class, 'index'])
        ->middleware('permission:outlets-access|warehouses-access')
        ->name('settings.outlets.index');
    Route::post('/settings/outlets', [OutletController::class, 'store'])
        ->middleware(['permission:outlets-create', 'step_up'])
        ->name('settings.outlets.store');
    Route::put('/settings/outlets/{outlet}', [OutletController::class, 'update'])
        ->middleware(['permission:outlets-update', 'step_up'])
        ->name('settings.outlets.update');
    Route::delete('/settings/outlets/{outlet}', [OutletController::class, 'destroy'])
        ->middleware(['permission:outlets-delete', 'step_up'])
        ->name('settings.outlets.destroy');

    // settings units
    Route::resource('/settings/units', UnitController::class)
        ->except('show')
        ->names('settings.units')
        ->middlewareFor('index', 'permission:units-access')
        ->middlewareFor('store', 'permission:units-create')
        ->middlewareFor('update', 'permission:units-update')
        ->middlewareFor('destroy', 'permission:units-delete');

    // settings webhooks (outbound event API)
    Route::resource('/settings/webhooks', WebhookEndpointController::class)
        ->except(['create', 'edit', 'show'])
        ->names('settings.webhooks')
        ->middlewareFor('index', 'permission:webhooks-access')
        ->middlewareFor('store', 'permission:webhooks-create')
        ->middlewareFor('update', 'permission:webhooks-update')
        ->middlewareFor('destroy', 'permission:webhooks-delete');
    Route::post('/settings/webhooks/{webhook}/test', [WebhookEndpointController::class, 'test'])
        ->middleware('permission:webhooks-update')
        ->name('settings.webhooks.test');
    Route::post('/settings/webhooks/deliveries/{delivery}/retry', [WebhookEndpointController::class, 'retryDelivery'])
        ->middleware('permission:webhooks-update')
        ->name('settings.webhooks.delivery.retry');

    // confirm payment for bank transfer
    Route::patch('/transactions/{transaction}/confirm-payment', [TransactionController::class, 'confirmPayment'])->middleware(['permission:transactions-confirm-payment', 'step_up'])->name('transactions.confirm-payment');

    // discount approval
    Route::get('/discount-approvals', [DiscountApprovalController::class, 'pending'])->middleware('permission:discounts-approve')->name('discount-approvals.pending');
    Route::post('/discount-approvals/{transaction}/approve', [DiscountApprovalController::class, 'approve'])->middleware('permission:discounts-approve')->name('discount-approvals.approve');
    Route::post('/discount-approvals/{transaction}/deny', [DiscountApprovalController::class, 'deny'])->middleware('permission:discounts-approve')->name('discount-approvals.deny');

    // reports
    Route::get('/reports/sales', [SalesReportController::class, 'index'])->middleware('permission:reports-access')->name('reports.sales.index');
    Route::get('/reports/profits', [ProfitReportController::class, 'index'])->middleware('permission:profits-access')->name('reports.profits.index');
    Route::get('/reports/insights', [AdvancedSalesInsightsController::class, 'index'])->middleware('permission:reports-access')->name('reports.insights.index');

    // aging & reminders
    Route::get('/aging', [AgingController::class, 'index'])->middleware('permission:receivables-access')->name('aging.index');

    // dine-in areas
    Route::resource('/dine-areas', DineAreaController::class)
        ->middleware('permission:dine-tables-access')
        ->except(['create', 'edit', 'show']);

    // dine-in tables
    Route::get('/dine-tables', [DineTableController::class, 'index'])->middleware('permission:dine-tables-access')->name('dine-tables.index');
    Route::post('/dine-tables', [DineTableController::class, 'store'])->middleware('permission:dine-tables-create')->name('dine-tables.store');
    Route::patch('/dine-tables/{dineTable}', [DineTableController::class, 'update'])->middleware('permission:dine-tables-update')->name('dine-tables.update');
    Route::delete('/dine-tables/{dineTable}', [DineTableController::class, 'destroy'])->middleware('permission:dine-tables-delete')->name('dine-tables.destroy');
    Route::get('/dine-tables/{dineTable}/qr', [DineTableController::class, 'qr'])->middleware('permission:dine-tables-access')->name('dine-tables.qr');

    // dine-in orders
    Route::get('/dine-orders', [App\Http\Controllers\Apps\DineOrderController::class, 'index'])->middleware('permission:dine-orders-access')->name('dine-orders.index');
    Route::post('/dine-orders/{dineOrder}/accept', [App\Http\Controllers\Apps\DineOrderController::class, 'accept'])->middleware('permission:dine-orders-process')->name('dine-orders.accept');
    Route::post('/dine-orders/{dineOrder}/reject', [App\Http\Controllers\Apps\DineOrderController::class, 'reject'])->middleware('permission:dine-orders-process')->name('dine-orders.reject');

    // dine-in sessions & bills
    Route::post('/dine-tables/{dineTable}/sessions', [DineSessionController::class, 'open'])
        ->middleware('permission:dine-bills-process')
        ->name('dine-sessions.store');
    Route::post('/dine-sessions/{dineSession}/close', [DineSessionController::class, 'close'])
        ->middleware('permission:dine-bills-process')
        ->name('dine-sessions.close');
    Route::post('/dine-sessions/{dineSession}/move', [DineSessionController::class, 'move'])
        ->middleware('permission:dine-bills-process')
        ->name('dine-sessions.move');
    Route::post('/dine-sessions/{dineSession}/merge', [DineSessionController::class, 'merge'])
        ->middleware('permission:dine-bills-process')
        ->name('dine-sessions.merge');

    Route::post('/dine-bills/{dineBill}/submit-cart', [DineBillController::class, 'submitCart'])
        ->middleware('permission:dine-bills-process')
        ->name('dine-bills.submit-cart');
    Route::delete('/dine-bills/{dineBill}/items/{dineOrderItem}', [DineBillController::class, 'voidItem'])
        ->middleware('permission:dine-bills-process')
        ->name('dine-bills.void-item');
    Route::post('/dine-bills/{dineBill}/split', [DineBillController::class, 'split'])
        ->middleware('permission:dine-bills-process')
        ->name('dine-bills.split');
    Route::post('/dine-bills/{dineBill}/settle', [DineBillController::class, 'settle'])
        ->middleware('permission:dine-bills-process')
        ->name('dine-bills.settle');

    // kitchen display
    Route::get('/kitchen', [KitchenController::class, 'index'])->middleware('permission:kitchen-access')->name('kitchen.index');
    Route::get('/kitchen/board', [KitchenController::class, 'board'])->middleware('permission:kitchen-access')->name('kitchen.board');
    Route::patch('/kitchen/items/{kitchenTicketItem}/status', [KitchenController::class, 'updateItemStatus'])->middleware('permission:kitchen-process')->name('kitchen.items.status');
    Route::post('/kitchen/tickets/{kitchenTicket}/cooking', [KitchenController::class, 'ticketCooking'])->middleware('permission:kitchen-process')->name('kitchen.tickets.cooking');
    Route::post('/kitchen/tickets/{kitchenTicket}/ready', [KitchenController::class, 'ticketReady'])->middleware('permission:kitchen-process')->name('kitchen.tickets.ready');
    Route::post('/kitchen/tickets/{kitchenTicket}/clear', [KitchenController::class, 'clearTicket'])->middleware('permission:kitchen-process')->name('kitchen.tickets.clear');
    Route::post('/kitchen/settings', [KitchenController::class, 'updateSettings'])->middleware('permission:kitchen-manage')->name('kitchen.settings');
    Route::get('/kitchen/stations', [KitchenStationController::class, 'index'])->middleware('permission:kitchen-manage')->name('kitchen.stations.index');
    Route::post('/kitchen/stations', [KitchenStationController::class, 'store'])->middleware('permission:kitchen-manage')->name('kitchen.stations.store');
    Route::patch('/kitchen/stations/{kitchenStation}', [KitchenStationController::class, 'update'])->middleware('permission:kitchen-manage')->name('kitchen.stations.update');
    Route::delete('/kitchen/stations/{kitchenStation}', [KitchenStationController::class, 'destroy'])->middleware('permission:kitchen-manage')->name('kitchen.stations.destroy');

    // modifier library
    Route::get('/modifiers', [ModifierController::class, 'index'])->middleware('permission:modifiers-access')->name('modifiers.index');
    Route::post('/modifiers/groups', [ModifierController::class, 'storeGroup'])->middleware('permission:modifiers-create')->name('modifiers.groups.store');
    Route::patch('/modifiers/groups/{modifierGroup}', [ModifierController::class, 'updateGroup'])->middleware('permission:modifiers-edit')->name('modifiers.groups.update');
    Route::delete('/modifiers/groups/{modifierGroup}', [ModifierController::class, 'destroyGroup'])->middleware('permission:modifiers-delete')->name('modifiers.groups.destroy');
    Route::post('/modifiers/options', [ModifierController::class, 'storeOption'])->middleware('permission:modifiers-create')->name('modifiers.options.store');
    Route::patch('/modifiers/options/{modifier}', [ModifierController::class, 'updateOption'])->middleware('permission:modifiers-edit')->name('modifiers.options.update');
    Route::delete('/modifiers/options/{modifier}', [ModifierController::class, 'destroyOption'])->middleware('permission:modifiers-delete')->name('modifiers.options.destroy');

    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

// dine-in public routes
Route::get('/dine/{token}', [DineMenuController::class, 'show'])->name('dine.menu');
Route::post('/dine/{token}/order', [DineOrderController::class, 'store'])->name('dine-order.store');
Route::get('/dine-order/{accessToken}', [DineOrderController::class, 'status'])->name('dine-order.status');
Route::get('/dine-order/{accessToken}/check', [DineOrderController::class, 'statusCheck'])->middleware('throttle:30,1')->name('dine-order.status-check');

require __DIR__.'/auth.php';
