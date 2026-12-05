export const STAFF_OPERATIONAL_ROLES = ['manager', 'order_staff', 'kitchen_staff', 'delivery_staff'];

export const STAFF_ROLE_OPTIONS = [
  { value: 'admin', label: 'Administrator' },
  { value: 'manager', label: 'Manager' },
  { value: 'order_staff', label: 'Order Staff' },
  { value: 'kitchen_staff', label: 'Kitchen Staff' },
  { value: 'delivery_staff', label: 'Delivery Staff' },
];

export const PERMISSION_MODULES = [
  {
    module: 'Dashboard',
    actions: [{ key: 'dashboard.view', label: 'View' }],
  },
  {
    module: 'Orders',
    actions: [
      { key: 'orders.view', label: 'View' },
      { key: 'orders.confirm', label: 'Confirm / Process' },
    ],
  },
  {
    module: 'Kitchen',
    actions: [
      { key: 'kitchen.view', label: 'View Queue' },
      { key: 'kitchen.update', label: 'Update Prep' },
    ],
  },
  {
    module: 'Delivery',
    actions: [
      { key: 'delivery.view', label: 'View Assigned' },
      { key: 'delivery.assign', label: 'Assign Driver' },
      { key: 'delivery.update', label: 'Update Status' },
    ],
  },
  {
    module: 'Inventory',
    actions: [
      { key: 'inventory.view', label: 'View Stock' },
      { key: 'inventory.adjust', label: 'Adjust Stock' },
    ],
  },
  {
    module: 'Customer Support',
    actions: [
      { key: 'support.view', label: 'View' },
      { key: 'support.manage', label: 'Add Notes' },
    ],
  },
  {
    module: 'Tasks',
    actions: [
      { key: 'tasks.view', label: 'View' },
      { key: 'tasks.manage', label: 'Create / Assign' },
    ],
  },
  {
    module: 'Reports',
    actions: [{ key: 'reports.view', label: 'View' }],
  },
  {
    module: 'Staff Management',
    actions: [
      { key: 'staff.view', label: 'View' },
      { key: 'staff.manage', label: 'Manage' },
    ],
  },
];

export const ALL_PERMISSION_KEYS = PERMISSION_MODULES.flatMap((m) =>
  m.actions.map((a) => a.key)
);

export const DEFAULT_ROLE_PERMISSIONS = {
  admin: ALL_PERMISSION_KEYS,
  manager: [
    'dashboard.view',
    'orders.view',
    'orders.confirm',
    'kitchen.view',
    'kitchen.update',
    'delivery.view',
    'delivery.assign',
    'inventory.view',
    'inventory.adjust',
    'support.view',
    'support.manage',
    'tasks.view',
    'tasks.manage',
    'reports.view',
    'staff.view',
  ],
  order_staff: [
    'dashboard.view',
    'orders.view',
    'orders.confirm',
    'kitchen.view',
    'delivery.assign',
    'inventory.view',
    'support.view',
    'support.manage',
    'tasks.view',
  ],
  kitchen_staff: [
    'dashboard.view',
    'kitchen.view',
    'kitchen.update',
    'inventory.view',
    'tasks.view',
  ],
  delivery_staff: [
    'dashboard.view',
    'delivery.view',
    'delivery.update',
    'tasks.view',
  ],
};

export function computeEffectivePermissions({
  role,
  rolePermissions = null,
  addedPermissions = [],
  revokedPermissions = [],
}) {
  if (role === 'admin') return [...ALL_PERMISSION_KEYS];

  const base = Array.isArray(rolePermissions)
    ? rolePermissions
    : DEFAULT_ROLE_PERMISSIONS[role] || [];
  const added = Array.isArray(addedPermissions) ? addedPermissions : [];
  const revoked = new Set(Array.isArray(revokedPermissions) ? revokedPermissions : []);

  const merged = new Set([...base, ...added]);
  for (const r of revoked) {
    merged.delete(r);
  }
  return Array.from(merged);
}

export function checkPermission(effectivePermissions, perm, isAdmin = false) {
  if (isAdmin) return true;
  if (!perm) return true;
  return Array.isArray(effectivePermissions) && effectivePermissions.includes(perm);
}

export function formatRoleLabel(role) {
  const found = STAFF_ROLE_OPTIONS.find((r) => r.value === role);
  return found ? found.label : String(role || 'Staff').replace(/_/g, ' ');
}
