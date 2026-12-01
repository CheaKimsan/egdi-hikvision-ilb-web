import { useMemo, useState } from "react";
import {
    Button,
    Checkbox,
    Dialog,
    DialogActions,
    DialogBody,
    DialogContent,
    DialogSurface,
    DialogTitle,
    Field,
    Input,
    Textarea,
} from "@fluentui/react-components";
import CustomBtn from "../../../../../lib/helpers/shared/button/CustomBtn";
import MainTable from "../../../../../lib/helpers/shared/table/MainTable";
import { useUsersQuery } from "../../users/core/query";
import { useUpdateUserMutation } from "../../users/core/action";
import {
    useCreateRoleMutation,
    useDeleteRoleMutation,
    useUpdateRoleMutation,
} from "../core/action";
import type {
    PermissionAction,
    Role,
    RolePermission,
} from "../core/model";
import { permissionActions, permissionModules } from "../core/model";
import { useRolesQuery } from "../core/query";
import { Columns } from "./table/Columns";
import SearchField from "../../../../../lib/helpers/shared/search/SearchField";
import { UserShieldIcon } from "lucide-react";

type RoleDraft = {
    name: string;
    description: string;
    permissions: RolePermission[];
};

const emptyDraft: RoleDraft = { name: "", description: "", permissions: [] };

const RolePage: React.FC = () => {
    const rolesQuery = useRolesQuery();
    const roles = rolesQuery.data ?? [];
    const usersQuery = useUsersQuery();
    const users = usersQuery.data ?? [];
    const createRoleMutation = useCreateRoleMutation();
    const updateRoleMutation = useUpdateRoleMutation();
    const deleteRoleMutation = useDeleteRoleMutation();
    const updateUserMutation = useUpdateUserMutation();
    const [search, setSearch] = useState("");
    const [formOpen, setFormOpen] = useState(false);
    const [editingRole, setEditingRole] = useState<Role | null>(null);
    const [draft, setDraft] = useState<RoleDraft>(emptyDraft);
    const [formError, setFormError] = useState("");
    const [tableError, setTableError] = useState("");

    const filteredRoles = useMemo(() => {
        const query = search.trim().toLowerCase();
        if (!query) return roles;
        return roles.filter((role) =>
            [role.name, role.description].some((value) =>
                value.toLowerCase().includes(query),
            ),
        );
    }, [roles, search]);

    const openCreate = () => {
        setEditingRole(null);
        setDraft(emptyDraft);
        setFormError("");
        setFormOpen(true);
    };

    const openEdit = (role: Role) => {
        setEditingRole(role);
        setDraft({
            name: role.name,
            description: role.description,
            permissions: [...role.permissions],
        });
        setFormError("");
        setFormOpen(true);
    };

    const togglePermission = (moduleId: string, action: PermissionAction) => {
        const permission = `${moduleId}:${action}` as RolePermission;
        setDraft((current) => ({
            ...current,
            permissions: current.permissions.includes(permission)
                ? current.permissions.filter((item) => item !== permission)
                : [...current.permissions, permission],
        }));
    };

    const saveRole = async () => {
        if (rolesQuery.isLoading || rolesQuery.isError) {
            setFormError("Role data is not available. Please try again.");
            return;
        }

        const name = draft.name.trim();
        if (!name) {
            setFormError("Enter a role name.");
            return;
        }
        if (
            roles.some(
                (role) =>
                    role.id !== editingRole?.id &&
                    role.name.toLowerCase() === name.toLowerCase(),
            )
        ) {
            setFormError("A role with this name already exists.");
            return;
        }

        if (editingRole) {
            const updatedRole = { ...editingRole, ...draft, name };
            try {
                if (editingRole.name !== name) {
                    if (usersQuery.isLoading || usersQuery.isError) {
                        setFormError("User assignments are not available. Please try again.");
                        return;
                    }
                    const assignedUsers = users.filter((user) => user.role === editingRole.name);
                    await Promise.all(
                        assignedUsers.map((user) =>
                            updateUserMutation.mutateAsync({
                                ...user,
                                role: name,
                            }),
                        ),
                    );
                }
                await updateRoleMutation.mutateAsync(updatedRole);
            } catch (error) {
                console.error("Failed to save role", error);
                setFormError("Could not save the role or update its assigned users. Please try again.");
                return;
            }
        } else {
            try {
                await createRoleMutation.mutateAsync({
                    name,
                    description: draft.description.trim(),
                    permissions: draft.permissions,
                });
            } catch (error) {
                console.error("Failed to create role", error);
                setFormError("Could not create the role. Please try again.");
                return;
            }
        }
        setFormOpen(false);
    };

    const handleDeleteRole = async (id: string) => {
        setTableError("");
        if (usersQuery.isLoading || usersQuery.isError) {
            setTableError("Cannot verify role assignments. Please try again.");
            return;
        }
        try {
            await deleteRoleMutation.mutateAsync(id);
        } catch (error) {
            console.error("Failed to delete role", error);
            setTableError("Could not delete the role. Please try again.");
        }
    };

    const columns = Columns({
        users,
        onEdit: openEdit,
        onDelete: (id) => {
            void handleDeleteRole(id);
        },
    });

    return (
        <section className="user-management-page role-management-page" aria-labelledby="role-management-title">
            <header className="user-management-header">
                <div>
                    <h1 id="role-management-title">Role Management</h1>
                    <p>Create roles and control access to each module.</p>
                </div>
                <CustomBtn
                    type="add"
                    label="Create role"
                    icon={<UserShieldIcon size={18} />}
                    className="user-management-create-button"
                    size="medium"
                    onClick={openCreate}
                />
            </header>

            <div className="search-toolbar ">
                <SearchField value={search} onChange={setSearch} placeholder="Search roles..." />
            </div>

            {(rolesQuery.isError || tableError) && (
                <p className="role-form-error" role="alert">
                    {tableError || "Could not load roles. Please try again."}
                </p>
            )}

            <div className="user-management-table">
                <MainTable
                    rows={filteredRoles}
                    columns={columns}
                    rowKey={(role) => role.id}
                    emptyText={rolesQuery.isLoading ? "Loading roles..." : "No roles found"}
                    pagination
                />
            </div>

            <Dialog open={formOpen} onOpenChange={(_, data) => setFormOpen(data.open)}>
                <DialogSurface className="role-form-dialog">
                    <DialogBody>
                        <DialogTitle>{editingRole ? "Edit role" : "Create role"}</DialogTitle>
                        <DialogContent>
                            <div className="role-form-fields">
                                <Field label="Role name" required>
                                    <Input
                                        autoFocus
                                        value={draft.name}
                                        maxLength={60}
                                        onChange={(_, data) => {
                                            setDraft((current) => ({ ...current, name: data.value }));
                                            setFormError("");
                                        }}
                                        placeholder="e.g. Camera Operator"
                                    />
                                </Field>
                                <Field label="Description">
                                    <Textarea
                                        value={draft.description}
                                        maxLength={200}
                                        onChange={(_, data) =>
                                            setDraft((current) => ({
                                                ...current,
                                                description: data.value,
                                            }))
                                        }
                                        placeholder="Describe what this role can do"
                                        resize="vertical"
                                    />
                                </Field>
                                <div className="role-permissions">
                                    <div className="role-permissions-heading">
                                        <div>
                                            <h3>Module permissions</h3>
                                            <p>Select the actions this role can perform.</p>
                                        </div>
                                        {permissionActions.map(({ id, label }) => (
                                            <span key={id}>{label}</span>
                                        ))}
                                    </div>
                                    {permissionModules.map(({ id, label }) => (
                                        <div className="role-permission-row" key={id}>
                                            <span>{label}</span>
                                            {permissionActions.map(({ id: action, label: actionLabel }) => (
                                                <Checkbox
                                                    key={action}
                                                    aria-label={`${actionLabel} ${label}`}
                                                    checked={draft.permissions.includes(
                                                        `${id}:${action}` as RolePermission,
                                                    )}
                                                    onChange={() =>
                                                        togglePermission(id, action)
                                                    }
                                                />
                                            ))}
                                        </div>
                                    ))}
                                </div>
                                {formError && <p className="role-form-error" role="alert">{formError}</p>}
                            </div>
                        </DialogContent>
                        <DialogActions>
                            <Button appearance="secondary" onClick={() => setFormOpen(false)}>
                                Cancel
                            </Button>
                            <Button
                                appearance="primary"
                                onClick={saveRole}
                                disabled={rolesQuery.isLoading || rolesQuery.isError
                                    || createRoleMutation.isPending
                                    || updateRoleMutation.isPending
                                    || updateUserMutation.isPending}
                            >
                                {editingRole ? "Save changes" : "Create role"}
                            </Button>
                        </DialogActions>
                    </DialogBody>
                </DialogSurface>
            </Dialog>

        </section>
    );
};

export default RolePage;