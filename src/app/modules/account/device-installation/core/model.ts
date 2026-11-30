import type { Timestamp } from "firebase/firestore";
import { AuditUser } from "../../users/core/model";

export interface IInstallation {
    key: string;
    deviceKey: string;
    vehicleKey: string;
    label: string;
    position: string;
    ip: string;
    httpPort: number | null;
    username: string,
    sdkPort: number | null;
    hasPassword: boolean;
    online: boolean;                  // written by a backend poller, not the form
    installedAt: Timestamp;
    notes: string;
    createdAt?: Timestamp;
    updatedAt?: Timestamp;
    createdBy?: AuditUser;
    updatedBy?: AuditUser;
}