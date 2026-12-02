import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
const email = process.argv[2]?.toLowerCase();
if (!email) { console.error("usage: npm run make-admin -- you@email.com"); process.exit(1); }
db.user.update({ where: { email }, data: { role: "ADMIN", emailVerified: true } })
  .then((u) => console.log(`${u.username} is now ADMIN`)).catch(() => console.error("no such user")).finally(() => db.$disconnect());
