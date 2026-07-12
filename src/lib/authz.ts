import { redirect } from "next/navigation";
import { requireSession, type SessionUser } from "./session";

export const ROLES = {
  ADMIN: "ADMIN",
  DOCTOR: "DOCTOR",
  NURSE: "NURSE",
  RECEPTIONIST: "RECEPTIONIST",
} as const;

/** Which roles may access each module. Pages call requireRole(...MODULE_ACCESS.x). */
export const MODULE_ACCESS = {
  billing: [ROLES.ADMIN, ROLES.RECEPTIONIST],
  services: [ROLES.ADMIN, ROLES.RECEPTIONIST],
  inventory: [ROLES.ADMIN, ROLES.NURSE],
  reports: [ROLES.ADMIN],
  staff: [ROLES.ADMIN],
  /** clinical records: creating/editing visits and lab results */
  clinical: [ROLES.ADMIN, ROLES.DOCTOR, ROLES.NURSE],
} as const;

/**
 * For pages: returns the session if the user's role is allowed,
 * otherwise redirects to the dashboard.
 */
export async function requireRole(
  ...roles: readonly string[]
): Promise<SessionUser> {
  const session = await requireSession();
  if (!roles.includes(session.role)) redirect("/");
  return session;
}

/**
 * For server actions: throws instead of redirecting so a form POST
 * from an unauthorized client fails loudly.
 */
export async function assertRole(
  ...roles: readonly string[]
): Promise<SessionUser> {
  const session = await requireSession();
  if (!roles.includes(session.role)) {
    throw new Error("Այս գործողությունը թույլատրված չէ ձեր դերի համար");
  }
  return session;
}
