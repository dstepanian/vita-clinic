"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { createSession, destroySession } from "@/lib/session";
import { lockedForMinutes, recordFailure, recordSuccess } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";

export type LoginState = { error?: string };

export async function login(
  _prev: LoginState,
  formData: FormData
): Promise<LoginState> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!username || !password) {
    return { error: "Լրացրեք բոլոր դաշտերը" };
  }

  const lockedMin = lockedForMinutes(username);
  if (lockedMin > 0) {
    return {
      error: `Չափազանց շատ սխալ փորձեր։ Փորձեք ${lockedMin} րոպեից։`,
    };
  }

  const user = await db.user.findUnique({ where: { username } });
  if (!user || !user.active || !bcrypt.compareSync(password, user.passwordHash)) {
    const nowLocked = recordFailure(username);
    await audit("LOGIN_FAILED", {
      userName: `«${username}»`,
      summary: nowLocked ? "Հաշիվն արգելափակվեց 15 րոպեով" : undefined,
    });
    return {
      error: nowLocked
        ? "Չափազանց շատ սխալ փորձեր։ Հաշիվն արգելափակված է 15 րոպեով։"
        : "Սխալ մուտքանուն կամ գաղտնաբառ",
    };
  }

  recordSuccess(username);
  await createSession({
    id: user.id,
    username: user.username,
    name: `${user.firstName} ${user.lastName}`,
    role: user.role,
  });
  await audit("LOGIN", { userName: `${user.firstName} ${user.lastName} (${user.username})` });

  redirect("/");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}
