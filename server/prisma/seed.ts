import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();
if (!process.env.SEED_PASSWORD) throw new Error("Set SEED_PASSWORD in .env");
const passwordHash = await bcrypt.hash(process.env.SEED_PASSWORD, 12);

async function company(name: string) {
  return db.company.upsert({ where: { name }, update: {}, create: { name } });
}
async function outlet(companyId: string, name: string) {
  return db.outlet.upsert({
    where: { companyId_name: { companyId, name } }, update: {}, create: { companyId, name },
  });
}
async function user(username: string, role: Role, companyId: string, outletId?: string) {
  await db.user.upsert({
    where: { username }, update: { passwordHash, isActive: true },
    create: { username, role, companyId, outletId, passwordHash },
  });
}

const kc = await company("Kettle & Crumb");
const kp = await outlet(kc.id, "Koregaon Park");
await outlet(kc.id, "Baner");
await user("admin", "ADMIN", kc.id);
await user("cashier.kp", "CASHIER", kc.id, kp.id);
await user("bar.kp", "BARISTA", kc.id, kp.id);

// A second company, only to prove that data does not mix
const other = await company("Other Cafe");
await user("other.admin", "ADMIN", other.id);

await db.$disconnect();
