import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, Link, router } from "@inertiajs/react";
import Button, { IconButton, buttonStyles } from "@/Components/UI/Button";
import Table from "@/Components/UI/Table";
import { IconArrowLeft, IconBrandWhatsapp, IconChecks, IconPlayerPlay, IconPlayerStop } from "@tabler/icons-react";
import toast from "react-hot-toast";

const formatDateTime = (value) =>
    value
        ? new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value))
        : "-";

export default function Show({ campaign }) {
    const processCampaign = () => {
        router.post(route("crm-campaigns.process", campaign.id), {}, {
            preserveScroll: true,
            onSuccess: () => toast.success("Campaign berhasil diproses"),
            onError: () => toast.error("Gagal memproses campaign"),
        });
    };

    const cancelCampaign = () => {
        router.post(route("crm-campaigns.cancel", campaign.id), {}, {
            preserveScroll: true,
            onSuccess: () => toast.success("Campaign dibatalkan"),
            onError: () => toast.error("Gagal membatalkan campaign"),
        });
    };

    return (
        <>
            <Head title={campaign.name} />
            <div className="mb-6">
                <Link href={route("crm-campaigns.index")} className="mb-3 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-primary-600">
                    <IconArrowLeft size={16} />
                    Kembali ke CRM campaigns
                </Link>
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{campaign.name}</h1>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {campaign.type} • status {campaign.status} • diproses {formatDateTime(campaign.processed_at)}
                        </p>
                    </div>
                    <div className="flex gap-2">
                        {campaign.status === "draft" && (
                            <Button onClick={processCampaign}>
                                <IconPlayerPlay size={16} />
                                Proses Audience
                            </Button>
                        )}
                        {campaign.status !== "cancelled" && campaign.status !== "processed" && (
                            <Button variant="danger" onClick={cancelCampaign}>
                                <IconPlayerStop size={16} />
                                Batalkan
                            </Button>
                        )}
                    </div>
                </div>
            </div>

            <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
                <div className="space-y-6">
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">Delivery Logs</h2>
                        <Table>
                            <Table.Thead>
                                <tr>
                                    <Table.Th>Customer</Table.Th>
                                    <Table.Th>Status</Table.Th>
                                    <Table.Th>Payload</Table.Th>
                                    <Table.Th className="w-36 text-center">Aksi</Table.Th>
                                </tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {campaign.logs.length > 0 ? (
                                    campaign.logs.map((log) => (
                                        <tr key={log.id}>
                                            <Table.Td>
                                                <Link href={log.customer ? route("customers.show", log.customer.id) : "#"} className="font-semibold text-slate-800 hover:text-primary-600 dark:text-slate-100">
                                                    {log.customer?.name || "Tanpa customer"}
                                                </Link>
                                                <p className="text-xs text-slate-500 dark:text-slate-400">{log.customer?.no_telp || "-"}</p>
                                            </Table.Td>
                                            <Table.Td>{log.status}</Table.Td>
                                            <Table.Td>
                                                <p className="line-clamp-2 text-sm text-slate-600 dark:text-slate-300">{log.payload?.message || "-"}</p>
                                            </Table.Td>
                                            <Table.Td className="text-center">
                                                <div className="flex items-center justify-center gap-2">
                                                    {log.payload?.whatsapp_url && (
                                                        <a
                                                            href={log.payload.whatsapp_url}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            aria-label="Buka WhatsApp"
                                                            className={buttonStyles({
                                                                size: "sm",
                                                                iconOnly: true,
                                                                variant: "secondary",
                                                                className:
                                                                    "border-success-200 bg-success-50 text-success-600 hover:bg-success-100",
                                                            })}
                                                        >
                                                            <IconBrandWhatsapp size={16} />
                                                        </a>
                                                    )}
                                                    {log.status !== "sent" && (
                                                        <IconButton
                                                            label="Tandai terkirim"
                                                            variant="secondary"
                                                            onClick={() => router.post(route("crm-campaign-logs.mark-sent", log.id))}
                                                            className="border-primary-200 bg-primary-50 text-primary-600 hover:bg-primary-100"
                                                        >
                                                            <IconChecks size={16} />
                                                        </IconButton>
                                                    )}
                                                </div>
                                            </Table.Td>
                                        </tr>
                                    ))
                                ) : (
                                    <Table.Empty colSpan={4} message="Belum ada delivery log untuk campaign ini." />
                                )}
                            </Table.Tbody>
                        </Table>
                    </div>
                </div>

                <div className="space-y-6">
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">Audience Snapshot</h2>
                        <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                            <pre className="overflow-x-auto whitespace-pre-wrap text-xs text-slate-600 dark:text-slate-300">
                                {JSON.stringify(campaign.audience_snapshot || [], null, 2)}
                            </pre>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">Template Pesan</h2>
                        <p className="whitespace-pre-wrap text-sm text-slate-600 dark:text-slate-300">
                            {campaign.message_template || "-"}
                        </p>
                    </div>
                </div>
            </div>
        </>
    );
}

Show.layout = (page) => <DashboardLayout children={page} />;
