import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Running KIDAKKAN ORIDAM database setup...");

  // Remove any previously seeded fake demo review if present
  const removedReviews = await prisma.review.deleteMany({
    where: {
      author: { email: { endsWith: "@sharenest.in" } },
    },
  });
  if (removedReviews.count > 0) {
    console.log(`Removed ${removedReviews.count} seeded demo review(s).`);
  }

  // Flag existing dev demo properties clearly as isDemo: true
  await prisma.property.updateMany({
    where: { host: { email: { endsWith: "@sharenest.in" } } },
    data: { isDemo: true, moderationStatus: "APPROVED" },
  });

  // Safe, env-driven initial Super Admin bootstrap (NO hardcoded credentials)
  const adminEmail = process.env.INITIAL_SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.INITIAL_SUPER_ADMIN_PASSWORD;
  const adminName = process.env.INITIAL_SUPER_ADMIN_NAME?.trim() || "Super Admin";

  if (adminEmail && adminPassword && adminPassword.length >= 10) {
    const existing = await prisma.user.findUnique({ where: { email: adminEmail } });
    if (!existing) {
      const passwordHash = await bcrypt.hash(adminPassword, 12);
      await prisma.user.create({
        data: {
          name: adminName,
          email: adminEmail,
          passwordHash,
          role: "SUPER_ADMIN",
          isVerified: true,
          isActive: true,
        },
      });
      console.log(`Initialized Super Admin account for ${adminEmail}`);
    } else if (existing.role !== "SUPER_ADMIN") {
      await prisma.user.update({
        where: { id: existing.id },
        data: { role: "SUPER_ADMIN", isVerified: true, isActive: true },
      });
      console.log(`Promoted ${adminEmail} to SUPER_ADMIN`);
    } else {
      console.log(`Super Admin already exists for ${adminEmail}`);
    }
  } else {
    console.log(
      "Skipping Super Admin bootstrap: set INITIAL_SUPER_ADMIN_EMAIL and INITIAL_SUPER_ADMIN_PASSWORD (10+ chars) in .env to initialize one."
    );
  }

  console.log("Database setup complete.");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
