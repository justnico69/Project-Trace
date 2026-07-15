require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const pg = require('pg');
const bcrypt = require('bcryptjs');

// We use DIRECT_URL for seeding same as migrations
const connectionString = process.env.DIRECT_URL;
const pool = new pg.Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  const adminPin = await bcrypt.hash('123456', 12);
  const superAdmin = await prisma.user.upsert({
    where: { universityId: 'admin001' },
    update: {},
    create: {
      universityId: 'admin001',
      name: 'Super Admin',
      pin: adminPin,
      role: 'SUPER_ADMIN',
    },
  });

  const instPin = await bcrypt.hash('654321', 12);
  const instructor = await prisma.user.upsert({
    where: { universityId: 'inst001' },
    update: {},
    create: {
      universityId: 'inst001',
      name: 'Instructor Bob',
      pin: instPin,
      role: 'INSTRUCTOR',
    },
  });

  console.log('Seeding completed successfully!');
  console.log('Super Admin ID: admin001, PIN: 123456');
  console.log('Instructor ID: inst001, PIN: 654321');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
