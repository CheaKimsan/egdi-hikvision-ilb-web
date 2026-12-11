import {
    collection, deleteField, doc, getDocs, serverTimestamp, updateDoc, writeBatch,
} from "firebase/firestore";
import { db } from "../../../../../config/firebase.config";
import { COLLECTIONS } from "../../../../../config/firestore.constant";
import { getCurrentAuditUser } from "../../../../../lib/helpers/services/auditUser.service";
import type { ChannelForm, IChannel, IDevice } from "./model";

export type DeviceInput = Omit<IDevice, "key">;

const stripDeviceCode = <T extends object>(input: T) => {
    const { deviceCode: _deviceCode, ...data } = input as T & { deviceCode?: unknown };
    return data;
};

const deviceRef = (key: string) => doc(db, COLLECTIONS.DEVICES, key);
const channelsRef = (deviceKey: string) =>
    collection(db, COLLECTIONS.DEVICES, deviceKey, COLLECTIONS.CHANNELS);


export const createDevice = async (
    input: DeviceInput,
    channels: ChannelForm[] = [],
): Promise<string> => {
    const audit = await getCurrentAuditUser();

    const ref = doc(collection(db, COLLECTIONS.DEVICES));
    const batch = writeBatch(db);

    batch.set(ref, {
        ...stripDeviceCode(input),
        key: ref.id,
        createdAt: serverTimestamp(),
        createdBy: audit,
        updatedAt: serverTimestamp(),
        updatedBy: audit,
    });

    // Create device channels
    channels.forEach((channel) => {
        const channelRef = doc(channelsRef(ref.id));

        batch.set(channelRef, {
            key: channelRef.id,
            channelNumber: Number(channel.channelNumber),
            channelName: channel.channelName.trim(),
            streamUrl: channel.streamUrl.trim(),
            enabled: channel.enabled,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
        });
    });

    await batch.commit();

    return ref.id;
};


export const updateDevice = async (device: IDevice): Promise<void> => {
    const audit = await getCurrentAuditUser();
    const { key, createdAt, createdBy, updatedAt, updatedBy, ...data } = device;
    await updateDoc(deviceRef(key), {
        ...stripDeviceCode(data),
        deviceCode: deleteField(),
        updatedAt: serverTimestamp(),
        updatedBy: audit,
    });
};

export const setDeviceActivation = async (key: string, activated: boolean): Promise<void> => {
    const audit = await getCurrentAuditUser();
    await updateDoc(deviceRef(key), {
        activated,
        updatedAt: serverTimestamp(),
        updatedBy: audit,
    });
};

export const deleteDevice = async (key: string): Promise<void> => {
    const channels = await getDocs(channelsRef(key));
    const batch = writeBatch(db);
    channels.docs.forEach((c) => batch.delete(c.ref));
    batch.delete(deviceRef(key));
    await batch.commit();
};


// Get all channels belonging to a device
export const getDeviceChannels = async (deviceKey: string): Promise<IChannel[]> => {
    const snapshot = await getDocs(channelsRef(deviceKey));
    return snapshot.docs.map((item) => ({ ...item.data(), key: item.id })) as IChannel[];
};


export const saveDeviceChannels = async (
    deviceKey: string,
    rows: ChannelForm[],
): Promise<void> => {
    const existing = await getDocs(channelsRef(deviceKey));
    const keep = new Set(rows.map((r) => r.key).filter(Boolean));
    const batch = writeBatch(db);

    existing.docs.forEach((d) => {
        if (!keep.has(d.id)) batch.delete(d.ref);
    });

    rows.forEach((row) => {
        const data = {
            channelNumber: Number(row.channelNumber),
            channelName: row.channelName.trim(),
            streamUrl: row.streamUrl.trim(), // "" when blank, Firestore rejects undefined
            enabled: row.enabled,
        };

        if (row.key) {
            batch.update(doc(channelsRef(deviceKey), row.key), {
                ...data,
                updatedAt: serverTimestamp(),
            });
        } else {
            const ref = doc(channelsRef(deviceKey));
            batch.set(ref, {
                ...data,
                key: ref.id,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
            });
        }
    });

    await batch.commit();
};