import { cloneElement, isValidElement } from 'react';

function renderIcon(icon, props) {
    if (!icon) return null;
    if (isValidElement(icon)) return cloneElement(icon, props);

    const Icon = icon;

    return <Icon {...props} />;
}

export default function SummaryCard({ title, value, description, icon, gradient, watermark = false }) {
    return (
        <div className={`relative overflow-hidden rounded-2xl p-5 bg-gradient-to-br ${gradient} text-white shadow-lg`}>
            {watermark ? (
                <div className="absolute top-0 right-0 w-24 h-24 opacity-20">
                    {renderIcon(icon, {
                        size: 96,
                        strokeWidth: 0.5,
                        className: 'transform translate-x-4 -translate-y-4',
                    })}
                </div>
            ) : null}
            <div className="relative flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/20">
                    {renderIcon(icon, { size: 22, strokeWidth: 1.8 })}
                </div>
                <div className="min-w-0">
                    <p className="text-sm font-medium text-white/80">{title}</p>
                    <p className="mt-1 truncate text-2xl font-bold">{value}</p>
                    {description ? (
                        <p className="mt-1 text-xs text-white/70">{description}</p>
                    ) : null}
                </div>
            </div>
        </div>
    );
}
