import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireSession } from "@/lib/session";
import {
  PageHeader,
  Card,
  Badge,
  thCls,
  tdCls,
  trCls,
} from "@/components/ui";
import { ROLE_LABELS } from "@/lib/labels";
import { createStaff, toggleStaff, resetPassword, setCommission } from "./actions";

export const dynamic = "force-dynamic";

export default async function StaffPage() {
  const session = await requireSession();
  if (session.role !== "ADMIN") redirect("/");

  const users = await db.user.findMany({
    orderBy: [{ role: "asc" }, { lastName: "asc" }],
  });

  return (
    <div className="max-w-5xl">
      <PageHeader title="Աշխատակիցներ" subtitle="Օգտատերեր և դերեր" />

      <Card className="p-5 mb-6">
        <h2 className="font-semibold text-slate-800 mb-3">
          Ավելացնել աշխատակից
        </h2>
        <form action={createStaff} className="grid md:grid-cols-4 gap-3">
          <div>
            <label htmlFor="lastName">Ազգանուն *</label>
            <input id="lastName" name="lastName" required className="w-full" />
          </div>
          <div>
            <label htmlFor="firstName">Անուն *</label>
            <input id="firstName" name="firstName" required className="w-full" />
          </div>
          <div>
            <label htmlFor="role">Դեր *</label>
            <select id="role" name="role" required className="w-full">
              <option value="DOCTOR">Բժիշկ</option>
              <option value="NURSE">Բուժքույր</option>
              <option value="RECEPTIONIST">Ընդունարան</option>
              <option value="ADMIN">Ադմինիստրատոր</option>
            </select>
          </div>
          <div>
            <label htmlFor="specialty">Մասնագիտություն</label>
            <input
              id="specialty"
              name="specialty"
              placeholder="բժիշկների համար"
              className="w-full"
            />
          </div>
          <div>
            <label htmlFor="phone">Հեռախոս</label>
            <input id="phone" name="phone" className="w-full" />
          </div>
          <div>
            <label htmlFor="username">Մուտքանուն *</label>
            <input id="username" name="username" required className="w-full" />
          </div>
          <div>
            <label htmlFor="password">Գաղտնաբառ *</label>
            <input
              id="password"
              name="password"
              type="password"
              required
              minLength={6}
              className="w-full"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium rounded-lg px-4 py-2.5 w-full"
            >
              Ավելացնել
            </button>
          </div>
        </form>
      </Card>

      <Card>
        <table className="w-full">
          <thead>
            <tr>
              <th className={thCls}>Անուն</th>
              <th className={thCls}>Մուտքանուն</th>
              <th className={thCls}>Դեր</th>
              <th className={thCls}>Մասնագիտություն</th>
              <th className={thCls}>Կոմիսիա</th>
              <th className={thCls}>Կարգավիճակ</th>
              <th className={thCls}>Գործողություններ</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className={trCls}>
                <td className={`${tdCls} font-medium text-slate-800`}>
                  {u.lastName} {u.firstName}
                </td>
                <td className={tdCls}>{u.username}</td>
                <td className={tdCls}>{ROLE_LABELS[u.role] ?? u.role}</td>
                <td className={tdCls}>{u.specialty ?? "—"}</td>
                <td className={tdCls}>
                  {u.role === "DOCTOR" ? (
                    <form
                      action={setCommission.bind(null, u.id)}
                      className="flex items-center gap-1"
                    >
                      <input
                        name="commissionPercent"
                        type="number"
                        min={0}
                        max={100}
                        defaultValue={u.commissionPercent}
                        className="!py-1 !px-2 text-xs w-16"
                      />
                      <span className="text-xs text-slate-400">%</span>
                      <button
                        type="submit"
                        className="text-xs text-slate-500 hover:text-sky-600"
                      >
                        ✓
                      </button>
                    </form>
                  ) : (
                    "—"
                  )}
                </td>
                <td className={tdCls}>
                  <Badge
                    className={
                      u.active
                        ? "bg-green-100 text-green-800"
                        : "bg-slate-100 text-slate-500"
                    }
                  >
                    {u.active ? "Ակտիվ" : "Անջատված"}
                  </Badge>
                </td>
                <td className={tdCls}>
                  <div className="flex items-center gap-3">
                    {u.id !== session.id && (
                      <form action={toggleStaff.bind(null, u.id, !u.active)}>
                        <button
                          type="submit"
                          className="text-xs text-sky-600 hover:underline"
                        >
                          {u.active ? "Անջատել" : "Միացնել"}
                        </button>
                      </form>
                    )}
                    <form
                      action={resetPassword.bind(null, u.id)}
                      className="flex items-center gap-1"
                    >
                      <input
                        name="password"
                        type="password"
                        placeholder="նոր գաղտնաբառ"
                        minLength={6}
                        required
                        className="!py-1 !px-2 text-xs w-32"
                      />
                      <button
                        type="submit"
                        className="text-xs text-slate-500 hover:text-sky-600 whitespace-nowrap"
                      >
                        Փոխել
                      </button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
