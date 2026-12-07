import type { ReactNode } from 'react';
import { IconPlus, IconTrash } from '@tabler/icons-react';
import Button, { IconButton } from './Button';
import { cn } from './cn';
import { useTranslation } from 'react-i18next';

type RepeaterProps<T> = {
    label?: ReactNode;
    description?: ReactNode;
    items?: T[];
    onAdd?: () => void;
    onRemove?: (index: number) => void;
    addLabel?: string;
    renderItem?: (item: T, index: number) => ReactNode;
    getKey?: (item: T, index: number) => string | number;
    emptyMessage?: string;
    className?: string;
};

export default function Repeater<T>({
    label,
    description,
    items = [],
    onAdd,
    onRemove,
    addLabel,
    renderItem,
    getKey,
    emptyMessage,
    className,
}: RepeaterProps<T>) {
    const { t } = useTranslation();
    return (
        <div className={cn('space-y-3', className)}>
            {label || description ? (
                <div>
                    {label ? <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{label}</p> : null}
                    {description ? <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{description}</p> : null}
                </div>
            ) : null}
            <div className="space-y-3">
                {items.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-slate-300 px-3 py-4 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                        {emptyMessage ?? t('common.labels.noDataYet')}
                    </p>
                ) : (
                    items.map((item, index) => (
                        <div key={getKey?.(item, index) ?? index} className="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
                            <div className="flex items-start gap-3">
                                <div className="min-w-0 flex-1">{renderItem(item, index)}</div>
                                {onRemove ? (
                                    <IconButton
                                        label={t('common.repeaterRemoveWithLabel', {
                                            label: label ?? t('common.labels.item'),
                                            index: index + 1,
                                        })}
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => onRemove(index)}
                                    >
                                        <IconTrash size={16} aria-hidden="true" />
                                    </IconButton>
                                ) : null}
                            </div>
                        </div>
                    ))
                )}
            </div>
            {onAdd ? (
                <Button variant="secondary" size="sm" onClick={onAdd}>
                    <IconPlus size={16} aria-hidden="true" />
                    {addLabel ?? t('common.buttons.add')}
                </Button>
            ) : null}
        </div>
    );
}