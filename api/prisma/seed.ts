import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient, Role } from "@prisma/client";

const prisma = new PrismaClient();

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password || password.length < 12) {
    throw new Error("Set ADMIN_EMAIL and a unique ADMIN_PASSWORD of at least 12 characters.");
  }
  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.user.upsert({
    where: { email },
    update: { role: Role.ADMIN, passwordHash },
    create: {
      email,
      passwordHash,
      name: "Aaryacloud Administrator",
      role: Role.ADMIN,
    },
  });
  console.log(`Administrator account provisioned: ${email}`);
}

seedAdmin()
  .catch((error: unknown) => {
    console.error("Could not provision administrator account.", error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
