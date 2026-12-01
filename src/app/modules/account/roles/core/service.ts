import {
    addDoc,
    collection,
    deleteDoc,
    doc,
    serverTimestamp,
    updateDoc,
} from "firebase/firestore";
import { db } from "../../../../../config/firebase.config";
import { COLLECTIONS } from "../../../../../config/firestore.constant";
import type { Role } from "./model";

export type RoleInput = Omit<Role, "id">;

export const createRole = async (role: RoleInput): Promise<void> => {
    await addDoc(collection(db, COLLECTIONS.ROLE), {
        ...role,
        id: doc(collection(db, COLLECTIONS.ROLE)).id,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    });
};

export const updateRole = async (role: Role): Promise<void> => {
    const { id, ...data } = role;
    await updateDoc(doc(db, COLLECTIONS.ROLE, id), {
        ...data,
        updatedAt: serverTimestamp(),
    });
};

export const deleteRole = async (id: string): Promise<void> => {
    await deleteDoc(doc(db, COLLECTIONS.ROLE, id));
};
