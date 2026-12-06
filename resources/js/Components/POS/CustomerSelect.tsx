import { useState, useRef, useEffect } from "react";
import { router } from "@inertiajs/react";
import { useTranslation } from "react-i18next";
import { post } from "@/Services/http";
import type { CustomerEntity } from "@/Types";
import {
    IconCrown,
    IconUser,
    IconSearch,
    IconCheck,
    IconChevronDown,
    IconUserPlus,
} from "@tabler/icons-react";
import Button from "@/Components/UI/Button";
import Input from "@/Components/UI/Input";
import Label from "@/Components/UI/Label";
import { CustomerHistoryButton } from "./CustomerHistoryPanel";
import AddCustomerModal from "./AddCustomerModal";

type CustomerSelectProps = {
    customers?: CustomerEntity[];
    selected: CustomerEntity | null;
    onSelect: (customer: CustomerEntity | null) => void;
    placeholder?: string;
    error?: string;
    label?: string;
    onCustomerAdded?: (customer: CustomerEntity) => void;
    tierOptions?: { value: string; label: string }[];
};

export default function CustomerSelect({
    customers = [],
    selected,
    onSelect,
    placeholder,
    error,
    label,
    onCustomerAdded,
    tierOptions = [],
}: CustomerSelectProps) {
    const { t } = useTranslation();
    const effectivePlaceholder = placeholder ?? t("transactions.customerPlaceholder");
    const [isOpen, setIsOpen] = useState(false);
    const [search, setSearch] = useState("");
    const [showAddModal, setShowAddModal] = useState(false);
    const containerRef = useRef(null);
    const inputRef = useRef(null);

    // Filter customers by search
    const filteredCustomers = customers.filter(
        (customer) =>
            String(customer.name ?? "")
                .toLowerCase()
                .includes(search.toLowerCase()) ||
            String(customer.no_telp ?? "")
                .toLowerCase()
                .includes(search.toLowerCase()) ||
            String(customer.member_code ?? "")
                .toLowerCase()
                .includes(search.toLowerCase())
    );

    // Close on click outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                containerRef.current &&
                !containerRef.current.contains(event.target)
            ) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () =>
            document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Focus search on open
    useEffect(() => {
        if (isOpen && inputRef.current) {
            inputRef.current.focus();
        }
    }, [isOpen]);

    const handleSelect = (customer) => {
        onSelect(customer);
        setIsOpen(false);
        setSearch("");
    };

    const handleAddCustomerSuccess = (newCustomer) => {
        setShowAddModal(false);
        // Reload page data to get updated customer list
        router.reload({ only: ["customers"] });
        onCustomerAdded?.(newCustomer);
        onSelect?.(newCustomer);
    };

    const handleUpgradeMember = async () => {
        if (!selected || selected.is_loyalty_member) {
            return;
        }

        try {
            const response = await post(
                route("customers.upgrade-member", selected.id),
                {
                    loyalty_tier: tierOptions[0]?.value || "regular",
                }
            );

            if (response.data.success) {
                onSelect?.(response.data.customer);
                router.reload({ only: ["customers"] });
            }
        } catch (error) {
            console.error("Upgrade member error:", error);
        }
    };

    return (
        <>
            <div ref={containerRef} className="relative w-full min-w-0">
                {/* Label */}
                {label && (
                    <Label className="mb-2">{label}</Label>
                )}

                {/* Customer selection stays full-width; actions flow below it. */}
                <div className="space-y-2">
                    <Button
                        variant="secondary"
                        fullWidth
                        onClick={() => setIsOpen(!isOpen)}
                        className={`
                            min-h-12 !h-auto justify-start gap-3 border-2 px-4 py-2 text-left
                            ${
                                isOpen
                                    ? "border-primary-500 ring-4 ring-primary-500/20"
                                    : error
                                    ? "border-danger-500"
                                    : "border-slate-200 dark:border-slate-700"
                            }
                            bg-white dark:bg-slate-900
                        `}
                    >
                        <div
                            className={`
                            w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0
                            ${
                                selected
                                    ? "bg-primary-100 dark:bg-primary-900/50"
                                    : "bg-slate-100 dark:bg-slate-800"
                            }
                        `}
                        >
                            <IconUser
                                size={18}
                                className={
                                    selected
                                        ? "text-primary-600 dark:text-primary-400"
                                        : "text-slate-400"
                                }
                            />
                        </div>
                        <div className="min-w-0 flex-1 overflow-hidden">
                            {selected ? (
                                <>
                                    <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                                        {selected.name}
                                    </p>
                                    {selected.no_telp && (
                                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                            {selected.no_telp}
                                        </p>
                                    )}
                                    {selected.member_code ? (
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                            {selected.member_code}
                                        </p>
                                    ) : null}
                                    <p className="text-[11px] text-primary-500 dark:text-primary-300 truncate">
                                        {selected.is_loyalty_member
                                            ? `${selected.loyalty_tier} • ${t("customers.loyaltyPointsShort", { points: selected.loyalty_points || 0 })}`
                                            : t("transactions.nonMember")}
                                    </p>
                                </>
                            ) : (
                                <p className="text-sm text-slate-400 dark:text-slate-500">
                                    {effectivePlaceholder}
                                </p>
                            )}
                        </div>
                        <IconChevronDown
                            size={18}
                            className={`text-slate-400 transition-transform ${
                                isOpen ? "rotate-180" : ""
                            }`}
                        />
                    </Button>

                    <div className="flex min-w-0 flex-wrap gap-2">
                        {/* History Button - Show when customer is selected */}
                        {selected && (
                            <CustomerHistoryButton
                                customerId={selected.id}
                                customerName={selected.name}
                                className="inline-flex h-10 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                            />
                        )}

                        {selected && !selected.is_loyalty_member ? (
                            <Button
                                variant="secondary"
                                onClick={handleUpgradeMember}
                                className="min-w-0 flex-1 border-primary-200 bg-primary-50 text-primary-600 hover:bg-primary-100 dark:border-primary-800 dark:bg-primary-950/30 dark:text-primary-300"
                                title={t("transactions.upgradeMember")}
                            >
                                <IconCrown size={16} className="shrink-0" />
                                <span className="truncate text-sm font-semibold">
                                    Upgrade member
                                </span>
                            </Button>
                        ) : null}

                        {/* Add Customer Button */}
                        <Button
                            variant="secondary"
                            onClick={() => setShowAddModal(true)}
                            className="min-w-10 flex-1 border-2 border-dashed border-primary-300 text-primary-500 hover:bg-primary-50 dark:border-primary-700 dark:hover:bg-primary-950/30"
                            title={t("transactions.newCustomer")}
                        >
                            <IconUserPlus size={18} className="shrink-0" />
                            <span className="truncate text-sm font-semibold">
                                {t("transactions.addCustomerShortLabel")}
                            </span>
                        </Button>
                    </div>
                </div>

                {/* Error Message */}
                {error && (
                    <p className="mt-1 text-xs text-danger-500">{error}</p>
                )}

                {/* Dropdown */}
                {isOpen && (
                    <div className="absolute left-0 right-0 top-full z-50 mt-2 w-full max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl animate-slide-up dark:border-slate-700 dark:bg-slate-900">
                        {/* Search */}
                        <div className="p-3 border-b border-slate-100 dark:border-slate-800">
                            <div className="relative">
                                <IconSearch
                                    size={18}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                                />
                                <Input
                                    ref={inputRef}
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder={t("transactions.searchMember")}
                                    aria-label={t("transactions.searchCustomer")}
                                    className="w-full h-10 pl-10 pr-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
                                />
                            </div>
                        </div>

                        {/* Customer List */}
                        <div className="max-h-60 overflow-y-auto scrollbar-thin">
                            {filteredCustomers.length > 0 ? (
                                <ul>
                                    {filteredCustomers.map((customer) => (
                                        <li key={customer.id}>
                                            <Button
                                                variant="ghost"
                                                fullWidth
                                                onClick={() =>
                                                    handleSelect(customer)
                                                }
                                                className={`
                                                    !h-auto justify-start gap-3 px-4 py-3 text-left
                                                    ${
                                                        selected?.id ===
                                                        customer.id
                                                            ? "bg-primary-50 dark:bg-primary-950/30"
                                                            : "hover:bg-slate-50 dark:hover:bg-slate-800"
                                                    }
                                                `}
                                            >
                                                <div
                                                    className={`
                                                    w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0
                                                    ${
                                                        selected?.id ===
                                                        customer.id
                                                            ? "bg-primary-500 text-white"
                                                            : "bg-slate-100 dark:bg-slate-800 text-slate-500"
                                                    }
                                                `}
                                                >
                                                    {selected?.id ===
                                                    customer.id ? (
                                                        <IconCheck size={16} />
                                                    ) : (
                                                        <span className="text-sm font-medium">
                                                            {customer.name
                                                                .charAt(0)
                                                                .toUpperCase()}
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                                                        {customer.name}
                                                    </p>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                                        {customer.no_telp ||
                                                            "-"}
                                                    </p>
                                                    {customer.member_code ? (
                                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                                            {customer.member_code}
                                                        </p>
                                                    ) : null}
                                                    <p className="text-[11px] text-primary-500 dark:text-primary-300 truncate">
                                                        {customer.is_loyalty_member
                                                            ? `${customer.loyalty_tier} • ${t("customers.loyaltyPointsShort", { points: customer.loyalty_points || 0 })}`
                                                            : t("transactions.nonMember")}
                                                    </p>
                                                </div>
                                            </Button>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <div className="py-8 text-center text-slate-400 dark:text-slate-500">
                                    <IconUser
                                        size={24}
                                        className="mx-auto mb-2 opacity-50"
                                    />
                                    <p className="text-sm">
                                        Pelanggan tidak ditemukan
                                    </p>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => {
                                            setIsOpen(false);
                                            setShowAddModal(true);
                                        }}
                                        className="mt-2 text-primary-500 hover:text-primary-600"
                                    >
                                        + {t("transactions.newCustomer")}
                                    </Button>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* Add Customer Modal */}
                <AddCustomerModal
                    isOpen={showAddModal}
                    onClose={() => setShowAddModal(false)}
                    onSuccess={handleAddCustomerSuccess}
                    tierOptions={tierOptions}
                />
            </>
        );
}
