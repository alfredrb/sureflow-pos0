import { BadgePercent, Users, Receipt, Keyboard, BarChart3, Package, Monitor, Network, Settings, ClipboardList, MonitorSpeaker, Percent, Calendar, DollarSign, AlertTriangle, Clock, CreditCard, ShieldCheck, GraduationCap, Siren, Wrench, Settings as SettingsIcon, ShieldAlert, HardDrive, ShoppingCart, Lock, FileJson, Activity, Award, Store, Building2, UserPlus, UserCog, ScrollText, Megaphone, ClipboardCheck, PackageX, TrendingDown, Scale, MessageSquare, Hash, BookOpen, Banknote, Headphones, GitBranch, MonitorPlay, FlaskConical, Timer, Gauge, Briefcase } from "lucide-react";

export const adminNavGroups = [
  {
    label: "Organization", icon: Building2, items: [
      { label: "Store Directory", path: "/admin/stores", icon: Store },
    ],
  },
  {
    label: "Register Control", icon: Monitor, items: [
      { label: "Registers", path: "/admin/registers", icon: Monitor },
      { label: "Network", path: "/admin/network", icon: Network },
      { label: "Register Log", path: "/admin/register-log", icon: ClipboardList },
      { label: "Remote Workstation", path: "/admin/remote-workstation", icon: MonitorSpeaker },
      { label: "Hardware Status", path: "/admin/hardware", icon: HardDrive },
      { label: "Customer Display", path: "/admin/customer-display", icon: MonitorPlay },
      { label: "Controller Updates", path: "/admin/controller-updates", icon: GitBranch },
      { label: "Cash Reconciliation", path: "/admin/cash-reconciliation", icon: DollarSign },
      { label: "EOD Reports", path: "/admin/eod-reports", icon: Calendar },
      { label: "Maintenance Log", path: "/admin-maintenance-log", icon: Wrench },
      { label: "Facility Management", path: "/admin/facility", icon: Building2 },
      { label: "Diagnostic Tools", path: "/admin/diagnostics", icon: Activity },
      { label: "POS Feedback", path: "/admin/pos-feedback", icon: MessageSquare },
    ],
  },
  {
    label: "Workforce", icon: Users, items: [
      { label: "Operators", path: "/admin/operators", icon: Users },
      { label: "New Employee", path: "/admin/employee-creation", icon: UserPlus },
      { label: "Job Codes", path: "/admin/job-codes", icon: Briefcase },
      { label: "Employee Manager", path: "/admin/employee-manager", icon: UserCog },
      { label: "Shift Scheduling", path: "/admin/shift-scheduling", icon: Clock },
      { label: "Staff Report", path: "/admin/staff-report", icon: BarChart3 },
      { label: "Associate Productivity", path: "/admin/productivity", icon: Timer },
      { label: "Payroll", path: "/admin/payroll", icon: DollarSign },
      { label: "Training Courses", path: "/admin/training", icon: GraduationCap },
    ],
  },
  {
    label: "Sales & Inventory", icon: ShoppingCart, items: [
      { label: "Inventory", path: "/admin/inventory", icon: Package },
      { label: "Vendor Insights", path: "/admin/vendor-insights", icon: Store },
      { label: "Vendor Companies", path: "/admin/vendor-companies", icon: Building2 },
      { label: "Transactions", path: "/admin/transactions", icon: Receipt },
      { label: "Beta Register Report", path: "/admin/beta-report", icon: FlaskConical },
      { label: "Beta Performance", path: "/admin/beta-performance", icon: Gauge },
      { label: "Discounts", path: "/admin/discounts", icon: Percent },
      { label: "Associate Discount", path: "/admin/associate-discount", icon: BadgePercent },
      { label: "Tax Exempt", path: "/admin/tax-exempt", icon: ShieldCheck },
      { label: "Loyalty Members", path: "/admin/loyalty-members", icon: Award },
      { label: "Gift Cards", path: "/admin/gift-cards", icon: CreditCard },
      { label: "Cheque Register", path: "/admin/check-register", icon: Banknote },
      { label: "Customer Service", path: "/admin/customer-service", icon: Headphones },
      { label: "Inventory Reconciliation", path: "/admin/inventory-reconciliation", icon: ClipboardCheck },
      { label: "Claims", path: "/admin/claims", icon: PackageX },
      { label: "Profit Loss", path: "/admin/profit-loss", icon: TrendingDown },
      { label: "Financials & Budget", path: "/admin/financials", icon: Scale },
    ],
  },
  {
    label: "Security & Alerts", icon: ShieldAlert, items: [
      { label: "Emergency Log", path: "/admin/emergency-log", icon: AlertTriangle },
      { label: "Loss Prevention", path: "/admin/loss-prevention", icon: ShieldAlert },
      { label: "System Alerts", path: "/admin-system-alerts", icon: Siren },
      { label: "Announcements", path: "/admin-announcements", icon: Megaphone },
      { label: "PCI Compliance", path: "/admin/pci-compliance", icon: ShieldCheck },
    ],
  },
  {
    label: "Setup & Config", icon: Settings, items: [
      { label: "Function Keys", path: "/admin/function-keys", icon: Keyboard },
      { label: "Action Codes", path: "/admin/action-codes", icon: Hash },
      { label: "Key Remapper", path: "/admin/keyboard-mapper", icon: Keyboard },
      { label: "Receipt Setup", path: "/admin/receipt", icon: Receipt },
      { label: "Training Guides", path: "/admin-training-guides", icon: GraduationCap },
      { label: "Store Settings", path: "/admin/settings", icon: SettingsIcon },
      { label: "Data Viewer", path: "/admin/data-viewer", icon: FileJson },
      { label: "Admin Permissions", path: "/admin/permissions", icon: Lock },
      { label: "Audit Trail", path: "/admin-audit-log", icon: ScrollText },
      { label: "Technical Documentation", path: "/admin/technical-docs", icon: BookOpen },
    ],
  },
];

export const adminPages = adminNavGroups.flatMap(g => g.items);