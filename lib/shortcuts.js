export const SHORTCUTS = [
  { keys: "Ctrl + K", label: "Open command search (jump anywhere)", href: null },
  { keys: "Ctrl + H", label: "Go to Dashboard", href: "/dashboard" },
  { keys: "F8", label: "New Sales Voucher", href: "/dashboard/vouchers/sales" },
  { keys: "F9", label: "New Purchase Voucher", href: "/dashboard/vouchers/purchase" },
  { keys: "Alt + L", label: "Customer Ledger", href: "/dashboard/ledgers/customers" },
  { keys: "Alt + S", label: "Supplier Ledger", href: "/dashboard/ledgers/suppliers" },
  { keys: "Alt + I", label: "Stock Items", href: "/dashboard/stock-items" },
  { keys: "Esc", label: "Back to Dashboard", href: "/dashboard" },
  { keys: "Ctrl + Q", label: "Log out", href: null },
];

export const COMMAND_DESTINATIONS = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Customer Ledger", href: "/dashboard/ledgers/customers" },
  { label: "Supplier Ledger", href: "/dashboard/ledgers/suppliers" },
  { label: "Stock Items", href: "/dashboard/stock-items" },
  { label: "Sales Voucher", href: "/dashboard/vouchers/sales" },
  { label: "Purchase Voucher", href: "/dashboard/vouchers/purchase" },
];