import { Menu, Transition } from "@headlessui/react";
import { router } from "@inertiajs/react";
import { IconLogout, IconRotate } from "@tabler/icons-react";
import { useForm } from "@inertiajs/react";
import { post as postRequest } from "@/Services/http";
import Button from "@/Components/UI/Button";
import i18n from "@/i18n";
export default function AuthDropdown({ auth, isMobile }) {
    const { post } = useForm();

    // define function logout
    const logout = async (e) => {
        e.preventDefault();

        post(route("logout"));
    };

    const resetTours = (e) => {
        e.preventDefault();

        // ponytail: plain axios — Inertia router rejects the JSON-only response
        postRequest(route("tours.reset"), {}, { headers: { Accept: "application/json" } })
            .then(() => router.reload({ only: ["auth"] }));
    };

    const avatarUrl = auth.user.avatar;
    const userInitial =
        auth.user.name?.charAt(0)?.toUpperCase() ??
        auth.user.email?.charAt(0)?.toUpperCase() ??
        "?";

    return (
        <>
            {isMobile === false ? (
                <Menu className="relative z-10" as="div">
                    <Menu.Button className="flex items-center rounded-full">
                        {avatarUrl ? (
                            <img
                                src={avatarUrl}
                                alt={auth.user.name}
                                className="w-10 h-10 rounded-full object-cover"
                            />
                        ) : (
                            <div className="w-10 h-10 rounded-full bg-primary-100 text-primary-700 dark:bg-primary-900/50 dark:text-primary-300 flex items-center justify-center font-semibold">
                                {userInitial}
                            </div>
                        )}
                    </Menu.Button>
                    <Transition
                        enter="transition duration-100 ease-out"
                        enterFrom="transform scale-95 opacity-0"
                        enterTo="transform scale-100 opacity-100"
                        leave="transition duration-75 ease-out"
                        leaveFrom="transform scale-100 opacity-100"
                        leaveTo="transform scale-95 opacity-0"
                    >
                        <Menu.Items className="absolute rounded-lg w-48 border mt-2 py-2 right-0 z-[100] bg-white dark:bg-slate-950 dark:border-slate-900">
                            <div className="flex flex-col gap-1.5 divide-y divide-slate-100 dark:divide-slate-900">
                                <Menu.Item>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        onClick={resetTours}
                                        className="!h-auto justify-start gap-2 px-3 py-1.5 text-sm text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
                                    >
                                        <IconRotate
                                            strokeWidth={"1.5"}
                                            size={"20"}
                                        />
                                        {i18n.t("tour.reset")}
                                    </Button>
                                </Menu.Item>
                                <Menu.Item>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        onClick={logout}
                                        className="!h-auto justify-start gap-2 px-3 py-1.5 text-sm text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
                                    >
                                        <IconLogout
                                            strokeWidth={"1.5"}
                                            size={"20"}
                                        />
                                        {i18n.t("common.logout")}
                                    </Button>
                                </Menu.Item>
                            </div>
                        </Menu.Items>
                    </Transition>
                </Menu>
            ) : (
                <div>
                    <div className="flex items-center">
                        {avatarUrl ? (
                            <img
                                src={avatarUrl}
                                alt={auth.user.name}
                                className="w-10 h-10 rounded-full object-cover"
                            />
                        ) : (
                            <div className="w-10 h-10 rounded-full bg-primary-100 text-primary-700 dark:bg-primary-900/50 dark:text-primary-300 flex items-center justify-center font-semibold">
                                {userInitial}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </>
    );
}
