import { router } from "@inertiajs/react";
import { Listbox, Transition } from "@headlessui/react";
import {
    IconBuildingStore,
    IconCheck,
    IconChevronDown,
} from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export default function OutletSwitcher({ outlet, outlets = [], locked = false }) {
    const { t } = useTranslation();
    if (outlets.length < 2) {
        return null;
    }

    const selected = outlets.find((item) => item.id === outlet?.id) ?? outlets[0];

    const handleChange = (nextOutlet) => {
        if (!nextOutlet || nextOutlet.id === outlet?.id) {
            return;
        }

        router.post(
            route("outlet.switch"),
            { outlet_id: nextOutlet.id },
            { preserveScroll: true },
        );
    };

    return (
        <Listbox value={selected} onChange={handleChange} by="id" disabled={locked}>
            {({ open }) => (
                <div className="relative">
                    <Listbox.Button
                        className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                        title={locked ? t("common.outletLocked") : t("common.selectOutlet")}
                    >
                        <IconBuildingStore size={18} className="shrink-0 text-primary-500" />
                        <span className="max-w-36 truncate">
                            {selected.code} - {selected.name}
                        </span>
                        <IconChevronDown
                            size={14}
                            className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
                        />
                    </Listbox.Button>

                    <Transition
                        enter="transition ease-out duration-100"
                        enterFrom="transform opacity-0 scale-95"
                        enterTo="transform opacity-100 scale-100"
                        leave="transition ease-in duration-75"
                        leaveFrom="transform opacity-100 scale-100"
                        leaveTo="transform opacity-0 scale-95"
                    >
                        <Listbox.Options className="absolute right-0 z-50 mt-2 max-h-72 w-64 overflow-auto rounded-xl bg-white p-1 shadow-lg ring-1 ring-slate-200 focus:outline-none dark:bg-slate-800 dark:ring-slate-700">
                            {outlets.map((item) => (
                                <Listbox.Option
                                    key={item.id}
                                    value={item}
                                    className={({ active, selected: isSelected }) =>
                                        `flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm ${
                                            active
                                                ? "bg-slate-100 dark:bg-slate-700"
                                                : ""
                                        } ${
                                            isSelected
                                                ? "text-primary-700 dark:text-primary-300"
                                                : "text-slate-700 dark:text-slate-200"
                                        }`
                                    }
                                >
                                    {({ selected: isSelected }) => (
                                        <>
                                            <span className="min-w-0 flex-1 truncate font-medium">
                                                {item.code} - {item.name}
                                            </span>
                                            {isSelected && (
                                                <IconCheck
                                                    size={16}
                                                    className="shrink-0 text-primary-600 dark:text-primary-400"
                                                />
                                            )}
                                        </>
                                    )}
                                </Listbox.Option>
                            ))}
                        </Listbox.Options>
                    </Transition>
                </div>
            )}
        </Listbox>
    );
}