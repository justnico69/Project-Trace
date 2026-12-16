import { cookies } from 'next/headers'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { SectionDashboard } from './section-dashboard'
import { verifyToken } from '@/lib/auth/jwt'
import { requireSectionOwnership } from '@/lib/auth/ownership'

export const dynamic = 'force-dynamic'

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

  // Get registered students for this section's roster (sorted alphabetically by name)
  const rosterStudentIds = section.rosters.map(r => r.studentId.trim())
  const rosterFilter = rosterStudentIds.flatMap(id => [
    { universityId: { equals: id, mode: 'insensitive' as const } },
    { id },
  ])
  const registeredUsers = rosterFilter.length > 0
    ? await prisma.user.findMany({
        where: {
          OR: rosterFilter,
          role: 'STUDENT',
        },
        orderBy: { name: 'asc' },
        select: {
          id: true,
          universityId: true,
          name: true,
          email: true,
        },
      })
    : []

  // Format section data for the client component
  const formattedSection = {
    ...section,
    rosters: section.rosters,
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

  // Fetch templates for deploying (minimal select to avoid overfetching question JSON)
  const availableTemplates = await prisma.quizTemplate.findMany({
    where: { instructorId: section.instructorId },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      title: true,
      description: true,
      category: true,
      week: true,
    }
  })

  // Fetch deployed activities (minimal select for template to avoid questions payload bloat)
  const deployedActivities = await prisma.sectionActivity.findMany({
    where: { sectionId },
    select: {
      id: true,
      sectionId: true,
      templateId: true,
      gradebookColumnId: true,
      isActive: true,
      openMode: true,
      period: true,
      scheduledOpenAt: true,
      scheduledCloseAt: true,
      latePenalty: true,
      dueDate: true,
      isFeedbackPublished: true,
      createdAt: true,
      template: {
        select: {
          id: true,
          title: true,
          description: true,
          week: true,
          category: true,
        }
      },
      _count: {
        select: { submissions: true }
      }
    },
    orderBy: { createdAt: 'desc' },
  })

  // Fetch the section's Gradebook settings, records, columns, and resources.
  const [gradebookSettings, gradebookRecords, gradebookColumns, sectionResources] = await Promise.all([
    prisma.gradebookSettings.findUnique({
      where: { sectionId }
    }),
    prisma.gradebookRecord.findMany({
      where: { sectionId }
    }),
    prisma.gradebookColumn.findMany({
      where: { sectionId },
      orderBy: { createdAt: 'asc' }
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
        gradebookColumns={gradebookColumns}
        resources={sectionResources}
      />
    </div>
  )
}
