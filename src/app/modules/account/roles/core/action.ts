import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { Role } from "./model";
import { rolesKeys } from "./query";
import { createRole, deleteRole, updateRole } from "./service";
import type { RoleInput } from "./service";

export const useCreateRoleMutation = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (role: RoleInput) => createRole(role),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: rolesKeys.all }),
    });
};

export const useUpdateRoleMutation = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (role: Role) => updateRole(role),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: rolesKeys.all }),
    });
};

export const useDeleteRoleMutation = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => deleteRole(id),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: rolesKeys.all }),
    });
};
