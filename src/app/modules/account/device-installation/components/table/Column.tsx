import { formatDateTime } from "../../../../../../lib/helpers/services/fmtDateTime";
import type { Column as TableColumn } from "../../../../../../lib/helpers/shared/table/MainTable";
import type { IDevice } from "../../../device-management/core/model";
import type { IVehicle } from "../../../vehicle/core/model";
import type { IInstallation } from "../../core/model";
import ActionCell from "./ActionCell";

type Handlers = {
    devicesByKey: Map<string, IDevice>;
    vehiclesByKey: Map<string, IVehicle>;
    onEdit: (installation: IInstallation) => void;
    onDelete: (key: string) => void;
};

const Dash = () => <span className="cell-dash">—</span>;

export function Columns({
    devicesByKey, vehiclesByKey, onEdit, onDelete,
}: Handlers): TableColumn<IInstallation>[] {
    return [
        {
            key: "No",
            title: "No",
            align: "left",
            width: 60, // Slightly smaller width for just numbers
            render: (_row, index) => index + 1,
        },
        {
            key: "device",
            title: "Device",
            render: (i) => {
                const d = devicesByKey.get(i.deviceKey);
                return d ? `${d.name}` : "Deleted device";
            },
        },
        {
            key: "vehicle",
            title: "Vehicle",
            render: (i) => {
                const v = vehiclesByKey.get(i.vehicleKey);
                return v ? `${v.name}` : "Deleted vehicle";
            },
        },
        {
            key: "label",
            title: "Label",
            dataIndex: "label"
        },
        {
            key: "username",
            title: "Username",
            render: (i) => i.username || <Dash />
        },
        {
            key: "position",
            title: "Position",
            dataIndex: "position"
        },
        {
            key: "ip",
            title: "IP address", render: (i) => i.ip || <Dash />
        },
        {
            key: "installedAt",
            title: "Installed",
            render: (i) => formatDateTime(i.installedAt)
        },
        {
            key: "createdBy",
            title: "Installed by",
            render: (i) => i.createdBy?.name || <Dash />
        },
        {
            key: "actions",
            title: "Actions",
            align: "right",
            width: 100,
            render: (i) => <ActionCell row={i} onEdit={onEdit} onDelete={onDelete} />,
        },
    ];
}