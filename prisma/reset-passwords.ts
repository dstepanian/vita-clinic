/**
 * Assigns a new strong random password to every active user and prints
 * them ONCE. Run at deployment (and whenever credentials may have leaked):
 *   npm run passwords:reset
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { randomInt } from "crypto";

const prisma = new PrismaClient();

// unambiguous alphabet (no 0/O, 1/l/I)
const ALPHABET = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";

function generatePassword(length = 12): string {
  return Array.from({ length }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
}

async function main() {
  const users = await prisma.user.findMany({
    where: { active: true },
    orderBy: { username: "asc" },
  });

  const rows: { username: string; name: string; password: string }[] = [];
  for (const u of users) {
    const password = generatePassword();
    await prisma.user.update({
      where: { id: u.id },
      data: { passwordHash: bcrypt.hashSync(password, 10) },
    });
    rows.push({
      username: u.username,
      name: `${u.firstName} ${u.lastName}`,
      password,
    });
  }

  console.log("\nNew passwords (shown ONCE — store them safely):\n");
  for (const r of rows) {
    console.log(
      `  ${r.username.padEnd(14)} ${r.password.padEnd(16)} (${r.name})`
    );
  }
  console.log("");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
