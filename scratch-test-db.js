const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function test() {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        role: true,
        weeklyHoursGoal: true
      }
    });
    console.log('Users in DB:', JSON.stringify(users, null, 2));

    const sessions = await prisma.classSession.findMany();
    console.log('Sessions in DB:', JSON.stringify(sessions, null, 2));
  } catch (error) {
    console.error('Error in scratch script:', error);
  } finally {
    await prisma.$disconnect();
  }
}

test();
