"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type NavItem = { href: string; label: string; icon: string; roles?: string[] };

const NAV: NavItem[] = [
  { href: "/", label: "Գլխավոր", icon: "🏠" },
  { href: "/patients", label: "Հիվանդներ", icon: "🧑‍⚕️" },
  { href: "/appointments", label: "Ընդունելություններ", icon: "📅" },
  { href: "/lab", label: "Լաբորատորիա", icon: "🧪" },
  { href: "/templates", label: "Ձևանմուշներ", icon: "📝", roles: ["ADMIN", "DOCTOR", "NURSE"] },
  { href: "/billing", label: "Հաշիվներ", icon: "💳", roles: ["ADMIN", "RECEPTIONIST"] },
  { href: "/services", label: "Ծառայություններ", icon: "📋", roles: ["ADMIN", "RECEPTIONIST"] },
  { href: "/inventory", label: "Պահեստ", icon: "📦", roles: ["ADMIN", "NURSE"] },
  { href: "/sms", label: "SMS", icon: "📱", roles: ["ADMIN", "RECEPTIONIST"] },
  { href: "/expenses", label: "Ծախսեր", icon: "🧾", roles: ["ADMIN"] },
  { href: "/reports", label: "Հաշվետվություններ", icon: "📊", roles: ["ADMIN"] },
  { href: "/staff", label: "Աշխատակիցներ", icon: "👥", roles: ["ADMIN"] },
  { href: "/audit", label: "Մատյան", icon: "📜", roles: ["ADMIN"] },
];

export function SidebarNav({ role }: { role: string }) {
  const pathname = usePathname();

  return (
    <nav className="flex-1 px-3 py-4 space-y-1">
      {NAV.filter((item) => !item.roles || item.roles.includes(role)).map(
        (item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                active
                  ? "bg-sky-600 text-white"
                  : "text-slate-300 hover:bg-slate-700/60 hover:text-white"
              }`}
            >
              <span className="text-base leading-none">{item.icon}</span>
              {item.label}
            </Link>
          );
        }
      )}
    </nav>
  );
}
