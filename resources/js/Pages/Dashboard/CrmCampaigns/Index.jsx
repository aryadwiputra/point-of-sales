import { useState } from "react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, Link, router } from "@inertiajs/react";
import { IconButton, buttonStyles } from "@/Components/UI/Button";
import ConfirmDialog from "@/Components/UI/ConfirmDialog";
import Pagination from "@/Components/App/Pagination";
import PageHeader from "@/Components/UI/PageHeader";
import Table from "@/Components/UI/Table";
import Select from "@/Components/UI/Select";
import Field from "@/Components/UI/Field";
import { IconBroadcast, IconCirclePlus, IconPencil, IconTrash } from "@tabler/icons-react";
import { useAuthorization } from "@/Utils/authorization";
import toast from "react-hot-toast";
import Badge from "@/Components/UI/Badge";
import { crmCampaignStatus } from "@/Utils/status";

export default function Index({ campaigns, filters }) {
    const { can } = useAuthorization();
    const [confirming, setConfirming] = useState(null);
    const handleFilterChange = (key, value) => {
        router.get(route("crm-campaigns.index"), { ...filters, [key]: value }, { preserveState: true, replace: true });
    };

    const handleDelete = () => {
        router.delete(route("crm-campaigns.destroy", confirming.id));
        toast.success("Data berhasil dihapus!");
        setConfirming(null);
    };

    return (
        <>
            <Head title="CRM Campaigns" />
            <div className="w-full">
                <PageHeader
                    className="mb-6"
                    title="CRM Campaigns"
                    description="Kelola promo broadcast, reminder, dan share invoice berbasis audience CRM."
                    actions={
                        can("crm-campaigns-create") && (
                            <Link
                                href={route("crm-campaigns.create")}
                                className={buttonStyles({
                                    className: "shadow-lg shadow-primary-500/30",
                                })}
                            >
                                <IconCirclePlus size={18} />
                                Buat Campaign
                            </Link>
                        )
                    }
                />

                <div className="mb-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                    <div className="grid gap-3 md:grid-cols-2">
                        <Field label="Tipe">
                            <Select
                                value={filters.type || ""}
                                onChange={(event) => handleFilterChange("type", event.target.value)}
                                fullWidth={false}
                                className="h-11"
                            >
                                <option value="">Semua Tipe</option>
                                <option value="promo_broadcast">Promo Broadcast</option>
                                <option value="invoice_share">Invoice Share</option>
                                <option value="due_date_reminder">Due Date Reminder</option>
                                <option value="repeat_order_reminder">Repeat Order Reminder</option>
                            </Select>
                        </Field>
                        <Field label="Status">
                            <Select
                                value={filters.status || ""}
                                onChange={(event) => handleFilterChange("status", event.target.value)}
                                fullWidth={false}
                                className="h-11"
                            >
                                <option value="">Semua Status</option>
                                <option value="draft">Draft</option>
                                <option value="ready">Ready</option>
                                <option value="processed">Processed</option>
                                <option value="cancelled">Cancelled</option>
                            </Select>
                        </Field>
                    </div>
                </div>

                <Table.Card title="Daftar CRM Campaign">
                    <Table>
                        <Table.Thead>
                            <Table.Tr>
                                <Table.Th>Campaign</Table.Th>
                                <Table.Th>Tipe</Table.Th>
                                <Table.Th>Status</Table.Th>
                                <Table.Th>Log</Table.Th>
                                <Table.Th className="w-36 text-center">Aksi</Table.Th>
                            </Table.Tr>
                        </Table.Thead>
                        <Table.Tbody>
                            {campaigns.data.length > 0 ? (
                                campaigns.data.map((campaign) => (
                                    <Table.Tr key={campaign.id}>
                                        <Table.Td>
                                            <Link href={route("crm-campaigns.show", campaign.id)} className="font-semibold text-slate-800 hover:text-primary-600 dark:text-slate-100">
                                                {campaign.name}
                                            </Link>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                Dibuat oleh {campaign.creator?.name || "-"}
                                            </p>
                                        </Table.Td>
                                        <Table.Td>{campaign.type}</Table.Td>
                                        <Table.Td>
                                            <Badge tone={crmCampaignStatus[campaign.status]?.tone}>
                                                {crmCampaignStatus[campaign.status]?.label ?? campaign.status}
                                            </Badge>
                                        </Table.Td>
                                        <Table.Td>{campaign.logs_count}</Table.Td>
                                        <Table.Td className="text-center">
                                            <div className="flex items-center justify-center gap-2">
                                                {can("crm-campaigns-update") && (
                                                    <Link
                                                        href={route("crm-campaigns.edit", campaign.id)}
                                                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-600 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300"
                                                    >
                                                        <IconPencil size={16} />
                                                    </Link>
                                                )}
                                                {can("crm-campaigns-delete") && (
                                                    <IconButton
                                                        label={`Hapus ${campaign.name}`}
                                                        variant="secondary"
                                                        onClick={() => setConfirming(campaign)}
                                                        className="border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/30 dark:text-rose-300"
                                                    >
                                                        <IconTrash size={16} />
                                                    </IconButton>
                                                )}
                                            </div>
                                        </Table.Td>
                                    </Table.Tr>
                                ))
                            ) : (
                                <Table.Empty colSpan={5} message="Belum ada campaign CRM.">
                                    <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                                        <IconBroadcast size={28} className="text-slate-400" />
                                    </div>
                                </Table.Empty>
                            )}
                        </Table.Tbody>
                    </Table>
                </Table.Card>

                {campaigns.last_page > 1 && <Pagination links={campaigns.links} />}
            </div>

            <ConfirmDialog
                open={Boolean(confirming)}
                onClose={() => setConfirming(null)}
                onConfirm={handleDelete}
                title="Hapus CRM Campaign"
                description={`Hapus campaign "${confirming?.name}"?`}
            />
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;
