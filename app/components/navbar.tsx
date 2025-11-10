"use client";

import {
  HomeIcon as HomeOutline,
  CalendarIcon as CalendarOutline,
  BriefcaseIcon as BriefcaseOutline,
  DocumentTextIcon as DocumentTextOutline,
  UserGroupIcon as UserGroupOutline,
  PresentationChartBarIcon as PresentationChartBarOutline,
  FolderOpenIcon as FolderOpenOutline,
  ChartBarIcon as ChartBarOutline,
  DocumentDuplicateIcon as DocumentDuplicateOutline,
  BanknotesIcon as BanknotesOutline,
  CircleStackIcon as CircleStackOutline,
} from "@heroicons/react/24/outline";
import {
  HomeIcon as HomeSolid,
  CalendarIcon as CalendarSolid,
  BriefcaseIcon as BriefcaseSolid,
  DocumentTextIcon as DocumentTextSolid,
  UserGroupIcon as UserGroupSolid,
  PresentationChartBarIcon as PresentationChartBarSolid,
  FolderOpenIcon as FolderOpenSolid,
  ChartBarIcon as ChartBarSolid,
  DocumentDuplicateIcon as DocumentDuplicateSolid,
  BanknotesIcon as BanknotesSolid,
  CircleStackIcon as CircleStackSolid,
} from "@heroicons/react/24/solid";
import clsx from "clsx";
import { useState } from "react";
import { useRouter } from "next/navigation";

export type IconKey =
  | "home"
  | "calendar"
  | "deals"
  | "contacts"
  | "roster"
  | "campaigns"
  | "media_kits"
  | "reports"
  | "invoices"
  | "payments"
  | "payouts";

type IconComponent = React.ComponentType<React.SVGProps<SVGSVGElement>>;

const ICON_MAP: Record<IconKey, { outline: IconComponent; solid: IconComponent }> = {
  home: { outline: HomeOutline, solid: HomeSolid },
  calendar: { outline: CalendarOutline, solid: CalendarSolid },
  deals: { outline: BriefcaseOutline, solid: BriefcaseSolid },
  contacts: { outline: DocumentTextOutline, solid: DocumentTextSolid },
  roster: { outline: UserGroupOutline, solid: UserGroupSolid },
  campaigns: {
    outline: PresentationChartBarOutline,
    solid: PresentationChartBarSolid,
  },
  media_kits: { outline: FolderOpenOutline, solid: FolderOpenSolid },
  reports: { outline: ChartBarOutline, solid: ChartBarSolid },
  invoices: {
    outline: DocumentDuplicateOutline,
    solid: DocumentDuplicateSolid,
  },
  payments: { outline: BanknotesOutline, solid: BanknotesSolid },
  payouts: { outline: CircleStackOutline, solid: CircleStackSolid },
};

type NavItemConfig = {
  id: IconKey;
  label: string;
};

type NavSectionConfig = {
  title: string;
  items: NavItemConfig[];
};

export type NavbarProps = {
  initialActiveId?: IconKey;
};

const NAV_SECTIONS: NavSectionConfig[] = [
  {
    title: "CRM",
    items: [
      { id: "deals", label: "Deals" },
      { id: "contacts", label: "Contacts" },
    ],
  },
  {
    title: "Assets",
    items: [
      { id: "roster", label: "Roster" },
      { id: "campaigns", label: "Campaigns" },
      { id: "media_kits", label: "Media Kits" },
      { id: "reports", label: "Reports" },
    ],
  },
  {
    title: "Payments",
    items: [
      { id: "invoices", label: "Invoices" },
      { id: "payments", label: "Payments" },
      { id: "payouts", label: "Payouts" },
    ],
  },
];

type NavItemProps = NavItemConfig & {
  activeId: IconKey;
  onSelect: (id: IconKey) => void;
};

function NavItem({ id, label, activeId, onSelect }: NavItemProps) {
  const { outline: OutlineIcon, solid: SolidIcon } = ICON_MAP[id];
  const isActive = activeId === id;
  const Icon = isActive ? SolidIcon : OutlineIcon;

  return (
    <button
      type="button"
      className={clsx(
        "group flex w-max pr-6 items-center gap-3 rounded-md py-1 text-[16px] transition cursor-pointer whitespace-nowrap",
        isActive ? "text-slate-900" : "text-slate-500 hover:text-slate-700"
      )}
      onClick={() => onSelect(id)}
    >
      <Icon
        className={clsx(
          "h-4 w-4 transition",
          isActive ? "text-slate-900" : "text-slate-500 group-hover:text-slate-900"
        )}
      />
      <span className="font-medium">{label}</span>
    </button>
  );
}

type NavSectionProps = NavSectionConfig & {
  activeId: IconKey;
  onSelect: (id: IconKey) => void;
};

function NavSection({ title, items, activeId, onSelect }: NavSectionProps) {
  return (
    <div className="flex flex-col gap-1">
      <p className="text-[14px] text-slate-400">{title}</p>
      {items.map((item) => (
        <NavItem key={item.id} {...item} activeId={activeId} onSelect={onSelect} />
      ))}
    </div>
  );
}

export default function Navbar({ initialActiveId = "home" }: NavbarProps = {}) {
  const [activeId, setActiveId] = useState<IconKey>(initialActiveId);
  const router = useRouter();
  const handleSelect = (id: IconKey) => {
    setActiveId(id);
    router.push(id === "home" ? "/" : `/${id}`);
  };
  return (
    <aside className="flex min-h-screen w-full max-w-[16rem] flex-col border-r border-slate-200/70 bg-slate-50/80 px-10 py-6 backdrop-blur">
      <div className="mb-4 flex items-center">
        <span className="text-m uppercase tracking-[0.2em] text-slate-400">July</span>
      </div>

      <nav className="flex flex-1 flex-col gap-4">
        <div className="flex flex-col gap-1">
          <NavItem id="home" label="Home" activeId={activeId} onSelect={handleSelect} />
          <NavItem
            id="calendar"
            label="Calendar"
            activeId={activeId}
            onSelect={handleSelect}
          />
        </div>

        <div className="flex flex-col gap-4">
          {NAV_SECTIONS.map((section) => (
            <NavSection
              key={section.title}
              {...section}
              activeId={activeId}
              onSelect={handleSelect}
            />
          ))}
        </div>
      </nav>
    </aside>
  );
}

