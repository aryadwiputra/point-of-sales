import { useCallback, useEffect, useState } from 'react';
import { Menu, Transition } from '@headlessui/react';
import { router, usePage } from '@inertiajs/react';
import {
    IconBell,
    IconPackage,
    IconReceipt,
    IconCurrencyDollar,
} from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';
import Button from '@/Themes/Modern/Components/UI/Button';
import { cn } from '@/Components/UI/cn';

type RawNotification = {
    id: number | string;
    title?: string;
    subtitle?: string;
    stock?: number;
    batch_number?: string;
    time?: string;
    type?: string;
};

type NotificationRow = RawNotification & {
    key: string;
    originalId?: number | string;
    title: string;
    subtitle: string;
    type: string;
    noAck?: boolean;
};

type NotificationProps = {
    lowStockNotifications?: RawNotification[];
    expiringBatchNotifications?: RawNotification[];
    receivableNotifications?: RawNotification[];
    payableNotifications?: RawNotification[];
};

export default function NotificationMenu() {
    const { t } = useTranslation();
    const {
        lowStockNotifications = [],
        expiringBatchNotifications = [],
        receivableNotifications = [],
        payableNotifications = [],
    } = usePage().props as unknown as NotificationProps;

    const buildItems = useCallback(
        (): NotificationRow[] => [
            ...lowStockNotifications.map((notification) => ({
                ...notification,
                key: `stock-${notification.id}`,
                originalId: notification.id,
                title: t('common.notifications.stockOut', { title: notification.title }),
                subtitle: t('common.notifications.stock', { stock: notification.stock }),
                type: 'stock',
            })),
            ...expiringBatchNotifications.map((notification) => ({
                ...notification,
                key: `batch-${notification.id}`,
                title: t('common.notifications.batchExpired', { title: notification.title }),
                subtitle: `${notification.batch_number} • ${t('common.notifications.stock', { stock: notification.stock })}`,
                type: 'stock',
                noAck: true,
            })),
            ...receivableNotifications.map((notification) => ({
                ...notification,
                key: `receivable-${notification.id}`,
                title: notification.title ?? '',
                subtitle: notification.subtitle ?? '',
                type: 'receivable',
            })),
            ...payableNotifications.map((notification) => ({
                ...notification,
                key: `payable-${notification.id}`,
                title: notification.title ?? '',
                subtitle: notification.subtitle ?? '',
                type: 'payable',
            })),
        ],
        [lowStockNotifications, expiringBatchNotifications, receivableNotifications, payableNotifications, t],
    );

    const [items, setItems] = useState<NotificationRow[]>(buildItems);

    useEffect(() => {
        setItems(buildItems());
    }, [buildItems]);

    const markRead = (item: NotificationRow) => {
        if (item.noAck) return;

        setItems((current) => current.filter((entry) => entry.key !== item.key));

        if (item.type === 'stock') {
            router.post(
                route('notifications.stock.read'),
                { product_id: item.originalId ?? item.id },
                { preserveScroll: true, preserveState: true },
            );
        }
    };

    const markAllRead = () => {
        setItems([]);
        router.post(route('notifications.stock.readAll'), {}, { preserveScroll: true, preserveState: true });
    };

    return (
        <Menu as="div" className="relative">
            <Menu.Button
                aria-label={items.length ? t('common.notifications.count', { count: items.length }) : t('common.notifications.title')}
                className="relative inline-flex h-11 w-11 items-center justify-center rounded-xl text-[var(--m-muted)] transition-colors hover:bg-[var(--m-surface-muted)] hover:text-[var(--m-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--m-accent)]"
            >
                <IconBell size={19} aria-hidden="true" />
                {items.length > 0 && (
                    <span aria-hidden="true" className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--m-danger)] px-1 text-[10px] font-semibold text-white">
                        {items.length}
                    </span>
                )}
            </Menu.Button>

            <Transition
                enter="transition duration-100 ease-out"
                enterFrom="scale-95 opacity-0"
                enterTo="scale-100 opacity-100"
                leave="transition duration-75 ease-in"
                leaveFrom="scale-100 opacity-100"
                leaveTo="scale-95 opacity-0"
            >
                <Menu.Items className="absolute right-0 z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-[var(--m-border)] bg-[var(--m-surface-solid)] p-2 shadow-[var(--m-shadow)] focus:outline-none">
                    <div className="flex items-center justify-between px-2 py-1.5">
                        <p className="text-sm font-semibold text-[var(--m-text)]">
                            {t('common.notifications.title')}
                        </p>
                        {items.some((item) => !item.noAck) && (
                            <Button variant="ghost" size="sm" onClick={markAllRead}>
                                {t('common.buttons.markRead')}
                            </Button>
                        )}
                    </div>

                    <div className="m-scroll max-h-80 space-y-1 overflow-y-auto">
                        {items.length === 0 && (
                            <p className="px-2 py-6 text-center text-sm text-[var(--m-muted)]">
                                {t('common.labels.noNotifications')}
                            </p>
                        )}
                        {items.map((item) => (
                            <Button
                                key={item.key}
                                variant="ghost"
                                fullWidth
                                onClick={() => markRead(item)}
                                disabled={item.noAck}
                                className={cn(
                                    '!h-auto items-start justify-start gap-3 rounded-xl px-2 py-2.5 text-left font-normal',
                                    item.noAck && 'cursor-default opacity-70',
                                )}
                            >
                                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--m-surface-muted)] text-[var(--m-muted)]">
                                    {item.type === 'receivable' ? (
                                        <IconReceipt size={16} aria-hidden="true" />
                                    ) : item.type === 'payable' ? (
                                        <IconCurrencyDollar size={16} aria-hidden="true" />
                                    ) : (
                                        <IconPackage size={16} aria-hidden="true" />
                                    )}
                                </span>
                                <span className="min-w-0">
                                    <span className="block truncate text-sm font-medium text-[var(--m-text)]">
                                        {item.title}
                                    </span>
                                    <span className="mt-0.5 block truncate text-xs text-[var(--m-muted)]">
                                        {item.subtitle}
                                        {item.time ? ` • ${item.time}` : ''}
                                    </span>
                                </span>
                            </Button>
                        ))}
                    </div>
                </Menu.Items>
            </Transition>
        </Menu>
    );
}
