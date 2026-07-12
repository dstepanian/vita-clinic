import { requireSession } from "@/lib/session";
import { SidebarNav } from "@/components/sidebar";
import { CommandPalette } from "@/components/command-palette";
import { Logo } from "@/components/logo";
import { ROLE_LABELS } from "@/lib/labels";
import { logout } from "@/app/login/actions";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireSession();

  return (
    <div className="flex-1 flex min-h-screen">
      {/* mobile nav toggle (CSS-only) */}
      <input type="checkbox" id="nav-toggle" className="hidden peer" />
      <label
        htmlFor="nav-toggle"
        className="lg:hidden fixed top-3 left-3 z-40 bg-slate-800 text-white rounded-lg px-3 py-2 text-lg leading-none cursor-pointer no-print"
        aria-label="Բացել ընտրացանկը"
      >
        ☰
      </label>
      <aside className="w-60 shrink-0 bg-slate-800 flex flex-col no-print max-lg:fixed max-lg:inset-y-0 max-lg:left-0 max-lg:z-30 max-lg:-translate-x-full max-lg:transition-transform peer-checked:max-lg:translate-x-0 max-lg:overflow-y-auto">
        <div className="px-4 py-5 border-b border-slate-700">
          <Logo size={38} dark />
        </div>

        <SidebarNav role={session.role} />

        <div className="px-4 py-4 border-t border-slate-700">
          <div className="text-sm text-white font-medium">{session.name}</div>
          <div className="text-xs text-slate-400 mb-2">
            {ROLE_LABELS[session.role] ?? session.role}
          </div>
          <form action={logout}>
            <button
              type="submit"
              className="text-xs text-slate-300 hover:text-white underline underline-offset-2"
            >
              Դուրս գալ
            </button>
          </form>
        </div>
      </aside>

      <main className="flex-1 min-w-0 p-6 lg:p-8 max-lg:pt-16">{children}</main>
      <CommandPalette />
    </div>
  );
}
