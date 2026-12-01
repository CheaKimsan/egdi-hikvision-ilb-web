import { useQuery } from "@tanstack/react-query";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../../../../../config/firebase.config";
import { COLLECTIONS } from "../../../../../config/firestore.constant";
import type { Role } from "./model";

export const rolesKeys = {
    all: ["roles"] as const,
};

export const fetchRoles = async (): Promise<Role[]> => {
    const snapshot = await getDocs(collection(db, COLLECTIONS.ROLE));

    return snapshot.docs
        .map((document) => ({
            ...document.data(),
            id: document.id,
        }) as Role)
        .sort((left, right) => left.name.localeCompare(right.name));
};

export const useRolesQuery = () =>
    useQuery({
        queryKey: rolesKeys.all,
        queryFn: fetchRoles,
        staleTime: 1000 * 60 * 5,
    });
