import { roleLabel } from "./staff-actions";

export function StaffRoleFields({ selected = [], keepSystemAdmin = false }: { selected?: string[]; keepSystemAdmin?: boolean }) {
  return <fieldset className="staff-role-fields"><legend>Roles</legend>
    {Object.entries(roleLabel).map(([role, label]) => {
      const locked = keepSystemAdmin && role === "SystemAdmin";
      return <label key={role}>
        {locked && <input type="hidden" name="roles" value={role} />}
        <input type="checkbox" name="roles" value={role} defaultChecked={locked || selected.includes(role)} disabled={locked} />
        {label}
      </label>;
    })}
    {keepSystemAdmin && <small>The last active System Admin keeps this role.</small>}
  </fieldset>;
}
