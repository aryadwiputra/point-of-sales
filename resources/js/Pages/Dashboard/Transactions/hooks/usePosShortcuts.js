import { useEffect } from "react";

export default function usePosShortcuts({
    searchInputRef,
    carts,
    selectedCustomer,
    mobileView,
    setMobileView,
    showShortcuts,
    setShowShortcuts,
    setNumpadOpen,
    setSearchQuery,
    handleSubmitTransaction,
}) {
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")
                return;

            switch (e.key) {
                case "/":
                case "F5":
                    e.preventDefault();
                    if (searchInputRef.current) {
                        searchInputRef.current.focus();
                    }
                    break;
                case "F1":
                    e.preventDefault();
                    setNumpadOpen(true);
                    break;
                case "F2":
                    e.preventDefault();
                    if (carts.length > 0 && selectedCustomer)
                        handleSubmitTransaction();
                    break;
                case "F3":
                    e.preventDefault();
                    setMobileView(
                        mobileView === "products" ? "cart" : "products"
                    );
                    break;
                case "F4":
                    e.preventDefault();
                    setShowShortcuts(!showShortcuts);
                    break;
                case "Escape":
                    setNumpadOpen(false);
                    setShowShortcuts(false);
                    setSearchQuery("");
                    break;
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [
        carts,
        selectedCustomer,
        mobileView,
        showShortcuts,
        handleSubmitTransaction,
        searchInputRef,
        setMobileView,
        setNumpadOpen,
        setSearchQuery,
        setShowShortcuts,
    ]);
}