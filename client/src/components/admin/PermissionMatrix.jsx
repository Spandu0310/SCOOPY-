import { Check } from 'lucide-react';
import { PERMISSION_MODULES } from '../../utils/rbac';

/**
 * Reusable Module x Action permission matrix.
 * - In 'role' mode: `selected` is the array of active permissions for the role, `onToggle(key)` toggles it.
 * - In 'staff' mode: compares `roleDefaults` against `added` and `revoked` so Admin can grant extra or revoke role defaults.
 */
export function PermissionMatrix({
  mode = 'staff',
  selected = [],
  roleDefaults = [],
  added = [],
  revoked = [],
  onToggle,
  disabled = false,
}) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-brand-border bg-white">
      <table className="w-full text-left text-xs">
        <thead className="border-b border-brand-border bg-brand-cream/70 uppercase text-brand-taupe">
          <tr>
            <th className="px-4 py-3 font-semibold">Module</th>
            <th className="px-4 py-3 font-semibold">Permissions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-brand-border">
          {PERMISSION_MODULES.map((group) => (
            <tr key={group.module} className="hover:bg-brand-paleBlush/15">
              <td className="whitespace-nowrap px-4 py-3 font-heading text-xs font-bold text-brand-chocolate">
                {group.module}
              </td>
              <td className="px-4 py-3">
                <div className="flex flex-wrap gap-2">
                  {group.actions.map((act) => {
                    let isChecked = false;
                    let badge = '';

                    if (mode === 'role') {
                      isChecked = selected.includes(act.key);
                    } else {
                      const inDefault = roleDefaults.includes(act.key);
                      const isAdded = added.includes(act.key);
                      const isRevoked = revoked.includes(act.key);
                      isChecked = (inDefault || isAdded) && !isRevoked;
                      if (isAdded && !inDefault) badge = 'Added';
                      if (isRevoked && inDefault) badge = 'Revoked';
                    }

                    return (
                      <button
                        key={act.key}
                        type="button"
                        disabled={disabled}
                        onClick={() => onToggle(act.key)}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-medium transition ${
                          isChecked
                            ? 'border-brand-pinkDeep bg-brand-paleBlush text-brand-chocolate'
                            : 'border-brand-border bg-white text-brand-taupe hover:border-brand-pinkDeep/50'
                        } disabled:opacity-50`}
                      >
                        <span
                          className={`flex h-4 w-4 items-center justify-center rounded border ${
                            isChecked
                              ? 'border-brand-pinkDeep bg-brand-pinkDeep text-white'
                              : 'border-brand-border bg-white'
                          }`}
                        >
                          {isChecked && <Check className="h-3 w-3" aria-hidden="true" />}
                        </span>
                        <span>{act.label}</span>
                        {badge && (
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                              badge === 'Added'
                                ? 'bg-brand-green/20 text-brand-greenDark'
                                : 'bg-[#FFF5F5] text-brand-error'
                            }`}
                          >
                            {badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
