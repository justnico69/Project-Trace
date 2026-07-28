/**
 * Load Test Seed Script
 * ---------------------
 * Creates 40 test student accounts and seeds a sample active quiz for the IT2R69 section.
 *
 * Usage:
 *   npx tsx scripts/seed-loadtest.ts              # Seed test data
 *   npx tsx scripts/seed-loadtest.ts --cleanup    # Remove all seeded test data
 */

import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import bcrypt from 'bcryptjs';

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const SECTION_NAME = 'IT2R69';
const STUDENT_COUNT = 40;
const TEST_PIN = '123456';
const STUDENT_ID_PREFIX = 'LT';
// Matches format: LT-001 ... LT-040
const buildStudentId = (i: number) => `${STUDENT_ID_PREFIX}-${String(i).padStart(3, '0')}`;

// ---------------------------------------------------------------------------
// Sample Java Basics Quiz (MCQ + Parson's Problem + Debug)
// ---------------------------------------------------------------------------
const SAMPLE_QUIZ_QUESTIONS = [
  {
    id: 'q1',
    type: 'MCQ',
    text: 'Which keyword is used to define a class in Java?',
    options: ['define', 'class', 'object', 'struct'],
    correctIndex: 1,
    maxScore: 1,
  },
  {
    id: 'q2',
    type: 'MCQ',
    text: 'What is the correct data type for a whole number in Java?',
    options: ['float', 'String', 'int', 'char'],
    correctIndex: 2,
    maxScore: 1,
  },
  {
    id: 'q3',
    type: 'MCQ',
    text: 'Which of the following is the entry point of a Java program?',
    options: [
      'public void main()',
      'public static void main(String[] args)',
      'static main()',
      'void start()',
    ],
    correctIndex: 1,
    maxScore: 1,
  },
  {
    id: 'q4',
    type: 'MCQ',
    text: 'What does `System.out.println()` do in Java?',
    options: [
      'Reads input from the user',
      'Imports a library',
      'Prints text to the console and moves to a new line',
      'Declares a variable',
    ],
    correctIndex: 2,
    maxScore: 1,
  },
  {
    id: 'q5',
    type: 'PARSON',
    text: 'Arrange the code blocks to create a valid Java program that prints "Hello, World!"',
    codeBlocks: [
      'System.out.println("Hello, World!");',
      'public class Main {',
      'public static void main(String[] args) {',
      '}',
      '}',
    ],
    correctCode:
      'public class Main {public static void main(String[] args) {System.out.println("Hello, World!");}}}',
    maxScore: 2,
  },
  {
    id: 'q6',
    type: 'DEBUG',
    text: 'The following Java code has a bug. Fix it so it correctly prints the sum of two numbers.',
    buggyCode: `public class Main {
  public static void main(String[] args) {
    int a = 5;
    int b = 10;
    System.out.println("Sum: " + a - b);
  }
}`,
    correctedCode: `public class Main {
  public static void main(String[] args) {
    int a = 5;
    int b = 10;
    System.out.println("Sum: " + (a + b));
  }
}`,
    maxScore: 2,
  },
];

// ---------------------------------------------------------------------------
// Seed
// ---------------------------------------------------------------------------
async function seed() {
  console.log(`\n🔍 Looking up section: ${SECTION_NAME}...`);
  const section = await prisma.section.findFirst({
    where: { name: SECTION_NAME },
    select: { id: true, name: true, instructorId: true },
  });

  if (!section) {
    console.error(`❌ Section "${SECTION_NAME}" not found in the database.`);
    console.error('   Make sure the section exists before running this script.');
    process.exit(1);
  }

  console.log(`✅ Found section: ${section.name} (${section.id})`);
  console.log(`\n👤 Creating ${STUDENT_COUNT} test students...`);

  const hashedPin = await bcrypt.hash(TEST_PIN, 10);
  let created = 0;
  let skipped = 0;

  for (let i = 1; i <= STUDENT_COUNT; i++) {
    const universityId = buildStudentId(i);
    const name = `Load Test Student ${String(i).padStart(3, '0')}`;

    // Check if already exists
    const existing = await prisma.user.findUnique({ where: { universityId } });
    if (existing) {
      skipped++;
      continue;
    }

    const user = await prisma.user.create({
      data: {
        universityId,
        name,
        email: `loadtest${i}@trace.local`,
        pin: hashedPin,
        role: 'STUDENT',
      },
    });

    // Add to section roster
    await prisma.roster.upsert({
      where: { sectionId_studentId: { sectionId: section.id, studentId: universityId } },
      update: {},
      create: { sectionId: section.id, studentId: universityId },
    });

    created++;
    process.stdout.write(`\r   Created ${created}/${STUDENT_COUNT} students...`);
  }

  console.log(`\n   ✅ Created: ${created} | Skipped (already exist): ${skipped}`);

  // ---------------------------------------------------------------------------
  // Create the sample quiz template + deploy it as an active activity
  // ---------------------------------------------------------------------------
  console.log('\n📝 Creating sample Java Basics Load Test Quiz...');

  const existingTemplate = await prisma.quizTemplate.findFirst({
    where: {
      instructorId: section.instructorId,
      title: '[LOADTEST] Java Basics Quiz',
    },
  });

  let template = existingTemplate;

  if (!template) {
    template = await prisma.quizTemplate.create({
      data: {
        title: '[LOADTEST] Java Basics Quiz',
        description: 'Auto-generated quiz for load testing. Safe to delete after testing.',
        instructorId: section.instructorId,
        questions: SAMPLE_QUIZ_QUESTIONS,
        category: 'QUIZ',
        timingMode: 'none',
      },
    });
    console.log(`   ✅ Template created: ${template.id}`);
  } else {
    console.log(`   ℹ️  Template already exists: ${template.id}`);
  }

  // Deploy quiz as an active activity in the section
  const existingActivity = await prisma.sectionActivity.findFirst({
    where: {
      sectionId: section.id,
      templateId: template.id,
      isActive: true,
    },
  });

  if (!existingActivity) {
    const activity = await prisma.sectionActivity.create({
      data: {
        sectionId: section.id,
        templateId: template.id,
        isActive: true,
        openMode: 'manual',
        period: 'MIDTERM',
      },
    });
    console.log(`   ✅ Activity deployed and ACTIVE: ${activity.id}`);
  } else {
    console.log(`   ℹ️  Activity already exists and is active: ${existingActivity.id}`);
  }

  console.log('\n🎉 Seed complete! You are ready to run the K6 load test.');
  console.log(`   Target URL: http://localhost:3000`);
  console.log(`   Student IDs: ${buildStudentId(1)} to ${buildStudentId(STUDENT_COUNT)}`);
  console.log(`   Student PIN: ${TEST_PIN}`);
  console.log('\n   Run the test with:');
  console.log('   k6 run tests/load/student-flow.js\n');
}

// ---------------------------------------------------------------------------
// Cleanup
// ---------------------------------------------------------------------------
async function cleanup() {
  console.log('\n🧹 Cleaning up load test data...');

  const section = await prisma.section.findFirst({
    where: { name: SECTION_NAME },
    select: { id: true, name: true, instructorId: true },
  });

  if (section) {
    // Remove all test student roster entries
    const studentIds = Array.from({ length: STUDENT_COUNT }, (_, i) => buildStudentId(i + 1));
    await prisma.roster.deleteMany({
      where: { sectionId: section.id, studentId: { in: studentIds } },
    });
    console.log('   ✅ Roster entries removed');

    // Deactivate and delete loadtest activities
    const template = await prisma.quizTemplate.findFirst({
      where: {
        instructorId: section.instructorId,
        title: '[LOADTEST] Java Basics Quiz',
      },
    });

    if (template) {
      await prisma.sectionActivity.deleteMany({
        where: { sectionId: section.id, templateId: template.id },
      });
      await prisma.quizTemplate.delete({ where: { id: template.id } });
      console.log('   ✅ Quiz template and activity removed');
    }
  }

  // Remove all test user accounts and their submissions
  let deleted = 0;
  for (let i = 1; i <= STUDENT_COUNT; i++) {
    const universityId = buildStudentId(i);
    const user = await prisma.user.findUnique({ where: { universityId } });
    if (user) {
      await prisma.submission.deleteMany({ where: { userId: user.id } });
      await prisma.user.delete({ where: { id: user.id } });
      deleted++;
    }
  }

  console.log(`   ✅ ${deleted} test student accounts removed`);
  console.log('\n🎉 Cleanup complete!\n');
}

// ---------------------------------------------------------------------------
// Entry Point
// ---------------------------------------------------------------------------
async function main() {
  const isCleanup = process.argv.includes('--cleanup');

  try {
    if (isCleanup) {
      await cleanup();
    } else {
      await seed();
    }
  } catch (error) {
    console.error('❌ Script failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main();
