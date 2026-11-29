import { IconPlus, IconTrash } from '@tabler/icons-react';
import Button, { IconButton } from './Button';
import { cn } from './cn';

export default function Repeater({
    label,
    description,
    items = [],
    onAdd,
    onRemove,
    addLabel = 'Tambah',
    renderItem,
    getKey,
    emptyMessage = 'Belum ada data.',
    className,
}) {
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
                        {emptyMessage}
                    </p>
                ) : (
                    items.map((item, index) => (
                        <div key={getKey?.(item, index) ?? index} className="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
                            <div className="flex items-start gap-3">
                                <div className="min-w-0 flex-1">{renderItem(item, index)}</div>
                                {onRemove ? (
                                    <IconButton
                                        label={`Hapus ${label ?? 'baris'} ${index + 1}`}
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
                    {addLabel}
                </Button>
            ) : null}
        </div>
    );
}