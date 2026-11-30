
import { useMemo, useState } from "react";
import { ServerPlus } from "lucide-react";
import { useQueries } from "@tanstack/react-query";

import CustomBtn from "../../../../../lib/helpers/shared/button/CustomBtn";
import MainTable from "../../../../../lib/helpers/shared/table/MainTable";
import SearchField from "../../../../../lib/helpers/shared/search/SearchField";
import StatusFilter, {
    ALL_STATUS,
} from "../../../../../lib/helpers/shared/filter/status/StatusFilter";

import type { ChannelForm, DeviceType, IDevice } from "../core/model";
import { channelsKeys, useDevicesQuery } from "../core/query";
import { getDeviceChannels } from "../core/service";

import {
    useCreateDeviceMutation,
    useDeleteDeviceMutation,
    useToggleDeviceActivationMutation,
    useUpdateDeviceMutation,
} from "../core/action";

import { useDeviceStore } from "../core/store";
import { Columns } from "./table/Columns";
import CreateDevicePage from "./form/CreateDevicePage";
import { activationFilterOptions } from "../../../../../lib/constants/Status";

const DEVICE_TYPES: DeviceType[] = ["mvr", "camera", "lightbar"];

const typeFilterOptions = DEVICE_TYPES.map((type, index) => ({
    key: index,
    name: type.toUpperCase(),
}));

const DeviceManagementPage: React.FC = () => {
    const { data: devices = [], isLoading } = useDevicesQuery();

    const createMutation = useCreateDeviceMutation();
    const updateMutation = useUpdateDeviceMutation();
    const { mutate: removeDevice } = useDeleteDeviceMutation();
    const { mutate: toggleActivation } = useToggleDeviceActivationMutation();

    const search = useDeviceStore((s) => s.search);
    const setSearch = useDeviceStore((s) => s.setSearch);
    const drawer = useDeviceStore((s) => s.drawer);
    const openCreate = useDeviceStore((s) => s.openCreate);
    const openEdit = useDeviceStore((s) => s.openEdit);
    const closeDrawer = useDeviceStore((s) => s.closeDrawer);

    const [typeFilter, setTypeFilter] = useState<string>(ALL_STATUS);
    const [statusFilter, setStatusFilter] = useState<string>(ALL_STATUS);

    // Fetch channels for each device
    const channelQueries = useQueries({
        queries: devices.map((device) => ({
            queryKey: channelsKeys.byDevice(device.key),
            queryFn: () => getDeviceChannels(device.key),
        })),
    });

    // Attach channels to devices for table display
    const devicesWithChannels = useMemo(
        () =>
            devices.map((device, index) => ({
                ...device,
                channels: channelQueries[index]?.data ?? [],
            })),
        [devices, channelQueries],
    );

    // Filter and search devices, including their channels
    const filteredDevices = useMemo(() => {
        const q = search.trim().toLowerCase();

        const selectedType =
            typeFilter === ALL_STATUS
                ? null
                : DEVICE_TYPES[Number(typeFilter)];

        return devicesWithChannels.filter((d) => {
            if (selectedType && d.type !== selectedType) return false;

            if (
                statusFilter !== ALL_STATUS &&
                String(d.activated ? 1 : 0) !== statusFilter
            ) {
                return false;
            }

            if (!q) return true;

            return [
                d.deviceCode,
                d.name,
                d.type,
                d.model,
                d.serialNo,
                d.firmware,
                d.activated ? "activated" : "not activated",
                ...d.channels.map((c) => c.channelName),
                ...d.channels.map((c) => c.streamUrl ?? ""),
            ].some((v) => (v ?? "").toLowerCase().includes(q));
        });
    }, [search, typeFilter, statusFilter, devicesWithChannels]);

    const saveDevice = async (
        device: IDevice,
        channels: ChannelForm[],
    ) => {
        if (drawer.mode === "edit") {
            await updateMutation.mutateAsync({ device, channels });
        } else {
            const {
                key: _k,
                createdAt: _c,
                updatedAt: _u,
                createdBy: _cb,
                updatedBy: _ub,
                ...data
            } = device;

            await createMutation.mutateAsync({
                input: data,
                channels,
            });
        }
    };

    const columns = useMemo(
        () =>
            Columns({
                onEdit: openEdit,
                onDelete: removeDevice,
                onToggleActivation: (key, activated) =>
                    toggleActivation({ key, activated }),
            }),
        [openEdit, removeDevice, toggleActivation],
    );

    return (
        <section
            className="device-management-page"
            aria-labelledby="device-management-title"
        >
            <header className="device-management-header">
                <div>
                    <h1 id="device-management-title">Device Management</h1>
                    <p>
                        Manage device identity, site assignment, and connection
                        settings.
                    </p>
                </div>

                <CustomBtn
                    type="add"
                    label="Add device"
                    icon={<ServerPlus size={18} />}
                    className="device-management-create-button"
                    size="medium"
                    onClick={openCreate}
                />
            </header>

            <div className="search-toolbar">
                <SearchField
                    value={search}
                    onChange={setSearch}
                    placeholder="Search devices..."
                />

                <StatusFilter
                    value={typeFilter}
                    onChange={setTypeFilter}
                    statuses={typeFilterOptions}
                    allLabel="All Types"
                />

                <StatusFilter
                    value={statusFilter}
                    onChange={setStatusFilter}
                    statuses={activationFilterOptions}
                    allLabel="All Status"
                />
            </div>

            <div className="device-management-table">
                <MainTable
                    rows={filteredDevices}
                    columns={columns}
                    rowKey={(d) => d.key}
                    emptyText="No devices found"
                    pagination
                    loading={
                        isLoading ||
                        channelQueries.some((query) => query.isLoading)
                    }
                />
            </div>

            <CreateDevicePage
                open={drawer.open}
                mode={drawer.mode}
                device={drawer.device}
                devices={devices}
                onClose={closeDrawer}
                onSave={saveDevice}
            />
        </section>
    );
};

export default DeviceManagementPage;
