import type { Timestamp } from "firebase/firestore";
import { AuditUser } from "../../users/core/model";

export type DeviceType = "mvr" | "camera" | "lightbar";

export interface IChannel {
    key: string;
    channelNumber: number;
    channelName: string;

    streamUrl?: string;
    enabled: boolean;

    createdAt?: Timestamp;
    updatedAt?: Timestamp;
}

export type ChannelForm = {
    key: string;
    channelNumber: string;
    channelName: string;
    streamUrl: string;
    enabled: boolean;
};

export interface IDevice {
    key: string;
    name: string;
    type: DeviceType;
    model: string;
    serialNo: string;
    firmware: string;
    encodingVersion?: string;
    webVersion?: string;
    pluginVersion?: string;
    channelCount?: number | null;
    hddCount?: number | null;
    alarmInputCount?: number | null;
    alarmOutputCount?: number | null;
    activated: boolean;
    createdAt?: Timestamp;
    updatedAt?: Timestamp;
    createdBy?: AuditUser;
    updatedBy?: AuditUser;
}