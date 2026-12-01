import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronUp } from "lucide-react";

export type InstallationOption = {
    key: string;
    deviceKey?: string;
    label?: string;
};

export type DeviceOption = {
    key: string;
    name?: string;
    deviceCode?: string;
};

type Props = {
    installations: InstallationOption[];
    devices: DeviceOption[];
    selectedKey: string | null;
    onSelect: (key: string) => void;
};

const InstallationSelector: React.FC<Props> = ({
    installations,
    devices,
    selectedKey,
    onSelect,
}) => {
    const [open, setOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);

    const items = useMemo(
        () =>
            installations.map((installation) => {
                const device = devices.find((d) => d.key === installation.deviceKey);
                return {
                    key: installation.key,
                    // device name first, then the installation label, then the device code
                    name:
                        device?.name ||
                        installation.label ||
                        device?.deviceCode ||
                        "Unnamed device",
                };
            }),
        [installations, devices],
    );

    const selected = items.find((item) => item.key === selectedKey);

    // close on Escape or when clicking outside
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
        const onClick = (e: MouseEvent) => {
            if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
        };
        window.addEventListener("keydown", onKey);
        window.addEventListener("mousedown", onClick);
        return () => {
            window.removeEventListener("keydown", onKey);
            window.removeEventListener("mousedown", onClick);
        };
    }, [open]);

    return (
        <div className="installation-selector" ref={rootRef}>
            <button
                type="button"
                className="installation-selector__trigger"
                aria-haspopup="listbox"
                aria-expanded={open}
                onClick={() => setOpen((v) => !v)}
            >
                <span className="installation-selector__dot" aria-hidden="true" />
                <span>{selected?.name ?? "Select device"}</span>
                <ChevronUp
                    size={14}
                    aria-hidden="true"
                    className={`installation-selector__chevron${open ? " is-open" : ""}`}
                />
            </button>

            {open && (
                <ul className="installation-selector__panel" role="listbox" aria-label="Select device">
                    {items.length === 0 && (
                        <li className="installation-selector__empty">No devices</li>
                    )}
                    {items.map((item) => {
                        const isSelected = item.key === selectedKey;
                        return (
                            <li key={item.key} role="option" aria-selected={isSelected}>
                                <button
                                    type="button"
                                    className={`installation-selector__item${isSelected ? " is-selected" : ""}`}
                                    onClick={() => {
                                        onSelect(item.key);
                                        setOpen(false);
                                    }}
                                >
                                    <span>{item.name}</span>
                                    {isSelected && <Check size={14} aria-hidden="true" />}
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
};

export default InstallationSelector;