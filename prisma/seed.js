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
  const pinHash = await bcrypt.hash('041704', 12);
  
  const superAdmin = await prisma.user.upsert({
    where: { universityId: 'admin' },
    update: {},
    create: {
      universityId: 'admin',
      name: 'Admin',
      pin: pinHash,
      role: 'SUPER_ADMIN',
    },
  });

  const instructor = await prisma.user.upsert({
    where: { universityId: '3266159' },
    update: {},
    create: {
      universityId: '3266159',
      name: 'Instructor',
      pin: pinHash,
      role: 'INSTRUCTOR',
    },
  });

  console.log('Seeding completed successfully!');
  console.log('Super Admin ID: admin, PIN: 041704');
  console.log('Instructor ID: 3266159, PIN: 041704');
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
