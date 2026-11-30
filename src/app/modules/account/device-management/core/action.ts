import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
    createDevice, deleteDevice, saveDeviceChannels, setDeviceActivation, updateDevice,
    type DeviceInput,
} from "./service";
import type { ChannelForm, IDevice } from "./model";
import { channelsKeys } from "./query";

export const useCreateDeviceMutation = () =>
    useMutation({
        mutationFn: ({
            input,
            channels,
        }: {
            input: DeviceInput;
            channels: ChannelForm[];
        }) => createDevice(input, channels),
    });
export const useUpdateDeviceMutation = () =>
    useMutation({
        mutationFn: async ({
            device,
            channels,
        }: {
            device: IDevice;
            channels: ChannelForm[];
        }) => {
            await updateDevice(device);
            await saveDeviceChannels(device.key, channels);
        },
    });
export const useToggleDeviceActivationMutation = () =>
    useMutation({
        mutationFn: ({ key, activated }: { key: string; activated: boolean }) =>
            setDeviceActivation(key, activated),
    });

export const useDeleteDeviceMutation = () =>
    useMutation({ mutationFn: (key: string) => deleteDevice(key) });


export const useSaveChannelsMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ deviceKey, channels }: { deviceKey: string; channels: ChannelForm[] }) =>
            saveDeviceChannels(deviceKey, channels),
        onSuccess: (_d, { deviceKey }) =>
            queryClient.invalidateQueries({ queryKey: channelsKeys.byDevice(deviceKey) }),
    });
};