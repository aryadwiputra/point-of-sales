import PosOrderDetails from "@/Components/POS/PosOrderDetails";
import PosPaymentMethods from "@/Components/POS/PosPaymentMethods";
import PosSplitTender from "@/Components/POS/PosSplitTender";
import PosBankSelector from "@/Components/POS/PosBankSelector";
import PosCashPayment from "@/Components/POS/PosCashPayment";
import PosPricingAdjustments from "@/Components/POS/PosPricingAdjustments";

export default function PosPaymentSection({
    checkout,
    pricing,
    selectedCustomer,
    bankAccounts,
    hidden,
}) {
    return (
        <div
            data-tour="pos-payment"
            className={`p-3 space-y-4 ${hidden ? "hidden" : ""}`}
        >
            <PosOrderDetails
                payLater={checkout.payLater}
                setPayLater={checkout.setPayLater}
                setSelectedBankAccount={checkout.setSelectedBankAccount}
                setPaymentMethod={checkout.setPaymentMethod}
                dueDate={checkout.dueDate}
                setDueDate={checkout.setDueDate}
                orderType={checkout.orderType}
                onOrderTypeChange={checkout.handleOrderTypeChange}
                isDelivery={checkout.isDelivery}
                courier={checkout.courier}
                setCourier={checkout.setCourier}
                shippingInput={pricing.shippingInput}
                setShippingInput={pricing.setShippingInput}
                discountInput={pricing.discountInput}
                setDiscountInput={pricing.setDiscountInput}
                orderNote={checkout.orderNote}
                setOrderNote={checkout.setOrderNote}
            />

            <PosPaymentMethods
                paymentOptions={checkout.paymentOptions}
                paymentMethod={checkout.paymentMethod}
                setPaymentMethod={checkout.setPaymentMethod}
                payLater={checkout.payLater}
                splitMode={checkout.splitMode}
                onToggleSplit={checkout.toggleSplit}
            />

            {checkout.splitMode && !checkout.payLater && (
                <PosSplitTender
                    splitTenders={checkout.splitTenders}
                    splitRemaining={checkout.splitRemaining}
                    paymentOptions={checkout.paymentOptions}
                    bankAccounts={bankAccounts}
                    onUpdateTender={checkout.updateSplitTender}
                />
            )}

            {checkout.paymentMethod === "bank_transfer" &&
                bankAccounts.length > 0 &&
                !checkout.payLater && (
                    <PosBankSelector
                        bankAccounts={bankAccounts}
                        selectedBankAccount={checkout.selectedBankAccount}
                        onSelect={checkout.setSelectedBankAccount}
                    />
                )}

            <PosCashPayment
                isCashPayment={checkout.isCashPayment}
                payable={pricing.payable}
                cash={checkout.cash}
                cashInput={checkout.cashInput}
                setCashInput={checkout.setCashInput}
                quickCashAmounts={checkout.quickCashAmounts}
            />

            <PosPricingAdjustments
                promoDiscount={pricing.promoDiscount}
                selectedCustomer={selectedCustomer}
                activePricingPreview={pricing.activePricingPreview}
                redeemPointsInput={pricing.redeemPointsInput}
                setRedeemPointsInput={pricing.setRedeemPointsInput}
                selectedVoucherId={pricing.selectedVoucherId}
                setSelectedVoucherId={pricing.setSelectedVoucherId}
            />
        </div>
    );
}