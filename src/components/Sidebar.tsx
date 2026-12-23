"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FlaskConical,
  ScanLine,
  CalendarClock,
  BarChart3,
  TriangleAlert,
  ClipboardList,
  Building2,
  Beaker,
  Wrench,
  Warehouse,
  Users,
  Mail,
  Inbox,
  ShieldAlert,
  FolderOpen,
  FileClock,
  KeyRound,
  CircleHelp,
  LogOut,
  ChevronDown,
  PanelLeftClose,
  PanelLeftOpen,
  type LucideIcon,
} from "lucide-react";
import { signOutAction } from "@/lib/actions/auth";
import { canTriageRequests, canManageSds, canReviewAsSupervisor, canManageInventoryAndCatalog, canViewAnalytics, isAdmin } from "@/lib/roles";
import { GlobalSearchDesktop } from "@/components/GlobalSearch";
import NotificationsBell from "@/components/NotificationsBell";

// Signed-in screens. Public pages and print layouts get no sidebar.
const APP_PATHS = /^\/(dashboard|samples|scan|calendar|projects|sds|requests|inventory|analytics|deviations|admin|notifications|profile|help|design)(\/|$)/;
const PRINT_PATHS = /\/(label|label-batch|certificate)$/;

const EXPANDED_W = "16rem";
const COLLAPSED_W = "4.5rem";
const STORAGE_KEY = "lims-sidebar-collapsed";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: boolean;
};

type NavGroup = {
  label: string;
  items: NavEntry[];
};

type NavChild = NavItem;

// A parent row that expands to reveal children (e.g. Reagents & Chemicals →
// Lab Inventory / Plant Stock). Rendered with the same visual language as
// plain NavItems so the group reads as one navigation unit.
type NavFolder = {
  key: string;
  label: string;
  icon: LucideIcon;
  children: NavChild[];
};

type NavEntry = NavItem | NavFolder;

function isFolder(entry: NavEntry): entry is NavFolder {
  return "children" in entry;
}

// A folder with a single visible child is shown as that child, so no role gets
// a submenu with only one entry.
function folder(key: string, label: string, icon: LucideIcon, children: NavChild[]): NavEntry[] {
  if (children.length === 0) return [];
  if (children.length === 1) return [{ href: children[0].href, label, icon }];
  return [{ key, label, icon, children }];
}

function buildGroups(role: string): NavGroup[] {
  const triage = canTriageRequests(role);
  const manage = canManageInventoryAndCatalog(role);

  const groups: NavGroup[] = [
    { label: "", items: [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard }] },
    {
      label: "Laboratory",
      items: [
        ...folder("samples", "Samples", FlaskConical, [
          { href: "/samples", label: "All Samples", icon: FlaskConical },
          ...(triage ? [{ href: "/requests", label: "Test Requests", icon: Inbox }] : []),
          { href: "/calendar", label: "TAT Calendar", icon: CalendarClock },
        ]),
        { href: "/scan", label: "Scan", icon: ScanLine },
        { href: "/projects", label: "Projects", icon: FolderOpen },
        ...folder("sds", "SDS Library", ShieldAlert, [
          { href: "/sds", label: "Products", icon: ShieldAlert },
          ...(canManageSds(role) ? [{ href: "/sds/ingredients", label: "Ingredients", icon: Beaker }] : []),
        ]),
      ],
    },
  ];

  if (manage) {
    groups.push({
      label: "Inventory",
      items: [
        // Lab Inventory is the lab's own stock with movements; Plant Stock is
        // the factory snapshot from the Stock Ending / Odoo export.
        ...folder("reagents-chem", "Reagents & Chemicals", Beaker, [
          { href: "/inventory/reagents", label: "Lab Inventory", icon: Beaker },
          { href: "/inventory/warehouse-stock", label: "Plant Stock", icon: Warehouse },
        ]),
        { href: "/inventory/equipment", label: "Equipment", icon: Wrench },
        { href: "/inventory/warehouse", label: "Storage Locations", icon: Warehouse },
      ],
    });
  }

  const quality: NavItem[] = [];
  if (canViewAnalytics(role)) quality.push({ href: "/analytics", label: "Analytics", icon: BarChart3 });
  if (canReviewAsSupervisor(role)) quality.push({ href: "/deviations", label: "Deviations", icon: TriangleAlert });
  if (quality.length > 0) groups.push({ label: "Quality", items: quality });

  const setup: NavEntry[] = [
    ...(manage
      ? folder("master-data", "Master Data", ClipboardList, [
          { href: "/admin/catalog", label: "Sample & Test Catalog", icon: ClipboardList },
          { href: "/admin/business-units", label: "Business Units", icon: Building2 },
        ])
      : []),
    ...(isAdmin(role)
      ? folder("administration", "Administration", Users, [
          { href: "/admin/users", label: "Users", icon: Users },
          { href: "/admin/audit", label: "Audit Log", icon: FileClock },
        ])
      : []),
  ];
  if (setup.length > 0) groups.push({ label: "Settings", items: setup });

  return groups;
}

// The most specific entry wins, so "/sds/ingredients" does not also light up "/sds".
function activeHrefFor(pathname: string, groups: NavGroup[]) {
  const hrefs = groups.flatMap((g) => g.items.flatMap((e) => (isFolder(e) ? e.children.map((c) => c.href) : [e.href])));
  return hrefs.filter((h) => isItemActive(pathname, h)).sort((a, b) => b.length - a.length)[0] ?? "";
}

function isItemActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function initialsFrom(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const chars = parts.slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("");
  return chars || "?";
}

function AccountMenuAction({
  href,
  label,
  icon: Icon,
  onNavigate,
}: {
  href: string;
  label: string;
  icon: LucideIcon;
  onNavigate: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className="flex items-center gap-2.5 px-4 py-2.5 text-[13px] font-medium text-text hover:bg-chip-bg transition-colors"
    >
      <Icon size={16} className="shrink-0 text-muted" />
      {label}
    </Link>
  );
}

function SidebarFolder({
  folder,
  activeHref,
  collapsed,
  onExpand,
}: {
  folder: NavFolder;
  activeHref: string;
  collapsed: boolean;
  onExpand: () => void;
}) {
  const Icon = folder.icon;
  const childActive = folder.children.some((c) => c.href === activeHref);
  // Open while you are inside it, unless you have opened or closed it yourself.
  const [chosen, setChosen] = useState<boolean | null>(null);
  const expanded = chosen ?? childActive;

  if (collapsed) {
    // Collapsed sidebar: clicking the icon expands the sidebar so the folder
    // (and its children) become visible — mirroring the rail's expand
    // behavior for plain items rather than navigating straight to the first
    // child, which would be surprising.
    return (
      <button
        type="button"
        onClick={onExpand}
        title={folder.label}
        aria-label={folder.label}
        className="relative flex items-center justify-center w-full px-2.5 py-2.5 rounded-xl text-[13px] font-semibold transition-colors text-muted hover:bg-chip-bg hover:text-text cursor-pointer"
      >
        <Icon size={18} strokeWidth={2} className="shrink-0" />
        {childActive && <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-danger shrink-0" />}
      </button>
    );
  }

  return (
    <div className="flex flex-col">
      <button
        type="button"
        onClick={() => setChosen(!expanded)}
        aria-expanded={expanded}
        className={`flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-semibold transition-colors cursor-pointer w-full text-left ${
          childActive ? "text-primary-dark" : "text-muted hover:bg-chip-bg hover:text-text"
        }`}
      >
        <Icon size={18} strokeWidth={2} className="shrink-0" />
        <span className="flex-1 truncate">{folder.label}</span>
        <ChevronDown
          size={15}
          strokeWidth={2}
          className={`text-faint transition-transform duration-150 shrink-0 ${expanded ? "rotate-180" : ""}`}
        />
      </button>
      {expanded && (
        <div className="flex flex-col gap-0.5 ml-[13px] pl-[18px] border-l border-border-soft mt-0.5">
          {folder.children.map((child) => {
            const active = child.href === activeHref;
            return (
              <Link
                key={child.href}
                href={child.href}
                className={`relative flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-medium transition-colors ${
                  active ? "bg-primary-soft text-primary-dark font-semibold" : "text-muted hover:bg-chip-bg hover:text-text"
                }`}
              >
                <span className="flex-1 truncate">{child.label}</span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function Sidebar({
  role,
  userName,
  unreadCount,
}: {
  role: string;
  userName: string;
  unreadCount: number;
}) {
  const pathname = usePathname();
  const groups = buildGroups(role);
  const activeHref = activeHrefFor(pathname, groups);
  const [menuOpen, setMenuOpen] = useState(false);
  // Hydration-safe collapsed state: SSR always renders the expanded sidebar
  // (width 16rem). The user's stored preference is read in an effect after
  // mount and applied without a mismatch — reading localStorage in the
  // useState initializer would make the first client render differ from the
  // server render (React hydration warning + layout flash).
  const [collapsed, setCollapsed] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      if (localStorage.getItem(STORAGE_KEY) === "1") setCollapsed(true);
    } catch {
      // localStorage unavailable (private mode etc.) — stay expanded
    }
  }, []);

  useEffect(() => {
    document.documentElement.style.setProperty("--sidebar-w", collapsed ? COLLAPSED_W : EXPANDED_W);
    try {
      localStorage.setItem(STORAGE_KEY, collapsed ? "1" : "0");
    } catch {
      // ignore storage write failures
    }
  }, [collapsed]);

  useEffect(() => {
    if (!menuOpen) return;
    function onDocClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const close = () => setMenuOpen(false);

  if (!APP_PATHS.test(pathname) || PRINT_PATHS.test(pathname)) return null;

  return (
    <>
    <NotificationsBell unreadCount={unreadCount} />
    <aside
      style={{ width: collapsed ? COLLAPSED_W : EXPANDED_W }}
      className="no-print hidden md:flex md:flex-col md:fixed md:inset-y-0 md:left-0 bg-white border-r border-border z-20 transition-[width] duration-200"
    >
      <div className="flex items-center h-16 shrink-0 border-b border-border px-3.5 gap-1.5">
        {!collapsed && (
          <Link href="/dashboard" className="flex-1 min-w-0 flex items-center px-1.5">
            <Image src="/zekindo-logo.png" alt="Zekindo" width={92} height={30} style={{ height: 26, width: "auto" }} />
          </Link>
        )}
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className={`w-9 h-9 rounded-lg flex items-center justify-center text-muted hover:bg-chip-bg hover:text-text transition-colors shrink-0 cursor-pointer ${
            collapsed ? "mx-auto" : ""
          }`}
        >
          {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        </button>
      </div>

      {!collapsed && (
        <div className="px-4 pt-4">
          <GlobalSearchDesktop />
        </div>
      )}

      <nav className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-3 flex flex-col gap-4">
        {groups.map((group) => (
          <div key={group.label}>
            {!collapsed && group.label && (
              <div className="px-2.5 mb-1.5 text-[11px] font-semibold text-faint uppercase tracking-wider whitespace-nowrap">
                {group.label}
              </div>
            )}
            <div className="flex flex-col gap-0.5">
              {group.items.map((item) => {
                if (isFolder(item)) {
                  return <SidebarFolder key={item.key} folder={item} activeHref={activeHref} collapsed={collapsed} onExpand={() => setCollapsed(false)} />;
                }
                const active = item.href === activeHref;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={collapsed ? item.label : undefined}
                    className={`relative flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-semibold transition-colors ${
                      collapsed ? "justify-center" : ""
                    } ${active ? "bg-primary-soft text-primary-dark" : "text-muted hover:bg-chip-bg hover:text-text"}`}
                  >
                    <Icon size={18} strokeWidth={2} className="shrink-0" />
                    {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                    {item.badge && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full bg-danger shrink-0 ${collapsed ? "absolute top-2 right-2" : ""}`}
                      />
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="relative border-t border-border p-3 shrink-0" ref={menuRef}>
        {menuOpen && (
          <div
            className={`menu-pop absolute bg-white border border-border rounded-[16px] shadow-[0_8px_28px_rgba(16,42,58,0.14)] py-1.5 overflow-hidden ${
              collapsed ? "left-[calc(100%+8px)] bottom-3 w-56" : "left-3 right-3 bottom-[64px]"
            }`}
          >
            <AccountMenuAction href="/profile/notifications" label="Notification Settings" icon={Mail} onNavigate={close} />
            <AccountMenuAction href="/profile/change-password" label="Reset Password" icon={KeyRound} onNavigate={close} />
            <AccountMenuAction href="/help" label="Help & Support" icon={CircleHelp} onNavigate={close} />
            <div className="my-1.5 border-t border-border-soft" />
            <form action={signOutAction}>
              <button
                type="submit"
                className="w-full flex items-center gap-2.5 text-left px-4 py-2.5 text-[13px] font-semibold text-danger cursor-pointer"
              >
                <LogOut size={16} className="shrink-0" />
                Sign Out
              </button>
            </form>
          </div>
        )}

        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          className={`w-full flex items-center gap-2.5 px-2 py-2 rounded-xl transition-colors cursor-pointer ${
            collapsed ? "justify-center" : ""
          } ${menuOpen ? "bg-primary-soft" : "hover:bg-chip-bg"}`}
          aria-label="Account menu"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
        >
          <span className="w-8 h-8 rounded-full bg-primary-soft flex items-center justify-center text-[12px] font-bold text-primary-dark shrink-0">
            {initialsFrom(userName)}
          </span>
          {!collapsed && (
            <>
              <span className="flex-1 min-w-0 text-left text-[13px] font-semibold text-text truncate">{userName}</span>
              <ChevronDown size={15} className={`text-muted transition-transform shrink-0 ${menuOpen ? "rotate-180" : ""}`} />
            </>
          )}
        </button>
      </div>
    </aside>
    </>
  );
}
