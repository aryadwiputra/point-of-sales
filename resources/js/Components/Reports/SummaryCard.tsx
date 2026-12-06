import { cloneElement, isValidElement } from "react";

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
                        className: "transform translate-x-4 -translate-y-4",
                    })}
                </div>
            ) : null}
            <div className="relative z-10">
                <div className="mb-2 flex items-center gap-2">
                    <div className="rounded-xl bg-white/20 p-2">
                        {renderIcon(icon, { size: 18 })}
                    </div>
                    <span className="text-sm font-medium opacity-90">{title}</span>
                </div>
                <p className="text-2xl font-bold">{value}</p>
                <p className="mt-1 text-sm opacity-80">{description}</p>
            </div>
        </div>
    );
}