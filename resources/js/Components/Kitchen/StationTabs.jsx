import React from "react";
import Button from "@/Components/UI/Button";

export default function StationTabs({ stations = [], selectedStationId = null, onSelect }) {
    return (
        <div className="flex gap-2 overflow-x-auto pb-1">
            <Button type="button" size="sm" variant={selectedStationId === null ? "primary" : "secondary"} onClick={() => onSelect(null)}>
                Semua station
            </Button>
            {stations.map((station) => (
                <Button
                    key={station.id}
                    type="button"
                    size="sm"
                    variant={selectedStationId === station.id ? "primary" : "secondary"}
                    onClick={() => onSelect(station.id)}
                >
                    {station.name}
                    {station.is_active === false ? (
                        <span className="ml-1 text-xs opacity-75">(nonaktif)</span>
                    ) : null}
                </Button>
            ))}
        </div>
    );
}
