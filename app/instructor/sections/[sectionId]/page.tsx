import { cookies } from 'next/headers'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { SectionDashboard } from './section-dashboard'
import { verifyToken } from '@/lib/auth/jwt'
import { requireSectionOwnership } from '@/lib/auth/ownership'

export default async function SectionPage({ params }: { params: Promise<{ sectionId: string }> }) {
  const { sectionId } = await params

  const cookieStore = await cookies()
  const token = cookieStore.get('access_token')?.value

  if (!token) redirect('/login')

  const user = await verifyToken(token)
  if (!user || (user.role !== 'INSTRUCTOR' && user.role !== 'SUPER_ADMIN')) {
    redirect('/login')
  }

  await requireSectionOwnership(sectionId, user)

  const section = await prisma.section.findUnique({
    where: { id: sectionId },
    include: {
      course: true,
      rosters: true,
    }
  })

  if (!section) {
    redirect('/instructor/sections')
  }

  // Get registered students for this section's roster
  const registeredUsers = await prisma.user.findMany({
    where: {
      universityId: { in: section.rosters.map(r => r.studentId) },
      role: 'STUDENT'
    },
    select: {
      id: true,
      universityId: true,
      name: true,
      email: true,
    }
  })

  // Format section data for the client component
  const formattedSection = {
    ...section,
    rosteredIds: section.rosters.map(r => r.studentId),
    registeredStudents: registeredUsers,
  }

  // Fetch pending registrations for this specific section. 
  const pendingRegistrations = await prisma.pendingRegistration.findMany({
    where: {
      status: 'PENDING',
      sectionId: sectionId,
    },
    orderBy: { createdAt: 'desc' },
  })

  // Fetch templates for deploying
  const availableTemplates = await prisma.quizTemplate.findMany({
    where: { instructorId: section.instructorId },
    orderBy: { createdAt: 'desc' },
  })

  // Fetch deployed activities
  const deployedActivities = await prisma.sectionActivity.findMany({
    where: { sectionId },
    include: {
      template: true,
      _count: {
        select: { submissions: true }
      }
    },
    orderBy: { createdAt: 'desc' },
  })

  // Fetch Gradebook settings, records, sessions, student submissions, columns, scores, and resources
  const [gradebookSettings, gradebookRecords, sessions, studentSubmissions, gradebookColumns, gradebookScores, sectionResources] = await Promise.all([
    prisma.gradebookSettings.findUnique({
      where: { sectionId }
    }),
    prisma.gradebookRecord.findMany({
      where: { sectionId }
    }),
    prisma.classSession.findMany({
      where: { sectionId },
      include: {
        attendances: true
      }
    }),
    prisma.submission.findMany({
      where: {
        userId: { in: registeredUsers.map(u => u.id) },
        activity: { sectionId }
      },
      select: {
        userId: true,
        score: true,
        activityId: true
      }
    }),
    prisma.gradebookColumn.findMany({
      where: { sectionId },
      orderBy: { createdAt: 'asc' }
    }),
    prisma.gradebookScore.findMany({
      where: { column: { sectionId } }
    }),
    prisma.sectionResource.findMany({
      where: { sectionId },
      orderBy: { createdAt: 'desc' }
    })
  ])

  return (
    <div className="p-6">
      <SectionDashboard 
        section={formattedSection} 
        pendingRegistrations={pendingRegistrations}
        availableTemplates={availableTemplates}
        deployedActivities={deployedActivities}
        gradebookSettings={gradebookSettings}
        gradebookRecords={gradebookRecords}
        sessions={sessions}
        submissions={studentSubmissions}
        gradebookColumns={gradebookColumns}
        gradebookScores={gradebookScores}
        resources={sectionResources}
      />
    </div>
  )
}
