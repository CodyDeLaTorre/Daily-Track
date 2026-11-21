import "dotenv/config";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient, type Role } from "../src/generated/prisma/client";
import { hashPassword } from "../src/lib/auth/password";
import { DEFAULT_SUPPLIES } from "../src/lib/supplies";

const db = new PrismaClient({
  adapter: new PrismaBetterSqlite3({ url: process.env.DATABASE_URL! }),
});

const DEV_PASSWORD = "password123";

async function clearDatabase() {
  await db.auditEvent.deleteMany();
  await db.logEntry.deleteMany();
  await db.supply.deleteMany();
  await db.rbtAssignment.deleteMany();
  await db.clientParent.deleteMany();
  await db.client.deleteMany();
  await db.session.deleteMany();
  await db.passwordResetToken.deleteMany();
  await db.user.deleteMany();
}

function createUser(email: string, name: string, role: Role, passwordHash: string) {
  return db.user.create({ data: { email, name, role, passwordHash } });
}

function createClient(firstName: string, lastName: string, rbtIds: string[], parentIds: string[]) {
  return db.client.create({
    data: {
      firstName,
      lastName,
      rbtAssignments: { create: rbtIds.map((rbtId) => ({ rbtId })) },
      parents: { create: parentIds.map((parentId) => ({ parentId })) },
      supplies: { create: DEFAULT_SUPPLIES.map((name) => ({ name })) },
    },
  });
}

function todayAt(hour: number, minute = 0) {
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  return date;
}

async function createSampleDay(clientId: string, authorId: string) {
  await db.logEntry.createMany({
    data: [
      { type: "TOILET", clientId, authorId, occurredAt: todayAt(8, 25), toiletResult: "VOID", toiletPrompted: true },
      { type: "MEAL", clientId, authorId, occurredAt: todayAt(8, 30), mealType: "BREAKFAST", amountEaten: "HALF" },
      { type: "NOTE", clientId, authorId, occurredAt: todayAt(11, 0), note: "Great focus during table work.", mood: "Energetic" },
      { type: "NAP", clientId, authorId, occurredAt: todayAt(12, 30), napEndedAt: todayAt(13, 0) },
    ],
  });
  await db.supply.update({
    where: { clientId_name: { clientId, name: "Wipes" } },
    data: { status: "LOW", updatedById: authorId },
  });
}

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to seed: this script deletes all data.");
  }

  await clearDatabase();
  const passwordHash = await hashPassword(DEV_PASSWORD);

  await createUser("admin@dailytrack.test", "Alex Admin", "ADMIN", passwordHash);
  const rbt = await createUser("rbt@dailytrack.test", "Riley Tech", "RBT", passwordHash);
  const rbt2 = await createUser("rbt2@dailytrack.test", "Jordan Tech", "RBT", passwordHash);
  const parent = await createUser("parent@dailytrack.test", "Pat Parent", "PARENT", passwordHash);
  const parent2 = await createUser("parent2@dailytrack.test", "Casey Parent", "PARENT", passwordHash);

  const sam = await createClient("Sam", "Rivera", [rbt.id], [parent.id]);
  await createClient("Mia", "Rivera", [rbt.id], [parent.id]);
  await createClient("Leo", "Chen", [rbt2.id], [parent2.id]);

  await createSampleDay(sam.id, rbt.id);
  console.log(`Seeded. All accounts use password: ${DEV_PASSWORD}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
