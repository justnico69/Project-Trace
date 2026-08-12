import { prisma } from "@/lib/prisma"
import { unstable_cache } from "next/cache"

export class SectionService {
  /**
   * Fetches all available sections for the signup process.
   * Uses Next.js unstable_cache to cache the results for 60 seconds.
   * This optimizes performance, prevents DB lag/overload during high traffic (e.g. registration period),
   * and mitigates potential DOS exploitation against the database.
   */
  static getSignupSections = unstable_cache(
    async () => {
      try {
        const sections = await prisma.section.findMany({
          select: { 
            id: true, 
            name: true 
          },
          orderBy: { 
            name: "asc" 
          }
        })
        return sections
      } catch (error) {
        console.error("Error fetching sections for signup:", error)
        // Return empty array to prevent application crash, allowing the UI to handle it gracefully
        return []
      }
    },
    ['signup-sections'],
    {
      revalidate: 60, // Cache for 60 seconds
      tags: ['sections'] // Allows on-demand revalidation if needed
    }
  )
}
