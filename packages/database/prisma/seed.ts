import { PrismaClient, AdminRole, AccountStatus } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const email = process.env.SEED_SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_SUPER_ADMIN_PASSWORD;
  const fullName = process.env.SEED_SUPER_ADMIN_NAME?.trim() || 'Super Admin';

  if (!email || !password) {
    throw new Error(
      'SEED_SUPER_ADMIN_EMAIL and SEED_SUPER_ADMIN_PASSWORD must be set to run the seed.',
    );
  }

  const existing = await prisma.adminUser.findFirst({
    where: {
      OR: [{ email }, { role: AdminRole.SUPER_ADMIN }],
    },
  });

  if (existing) {
    console.log(
      `Super Admin already exists (${existing.email}). Skipping without overwriting.`,
    );
    return;
  }

  const passwordHash = await argon2.hash(password, {
    type: argon2.argon2id,
  });

  const created = await prisma.adminUser.create({
    data: {
      email,
      passwordHash,
      fullName,
      role: AdminRole.SUPER_ADMIN,
      status: AccountStatus.ACTIVE,
      mustChangePassword: false,
    },
  });

  console.log(`Initial Super Admin created: ${created.email}`);
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
