'use client'

import * as React from 'react'
import { useSectionsManager } from './sections/hooks/useSectionsManager'
import { SectionCardGrid } from './sections/components/SectionCardGrid'
import { CreateSectionDialog } from './sections/components/CreateSectionDialog'
import { EditSectionDialog } from './sections/components/EditSectionDialog'
import { DeleteSectionDialog } from './sections/components/DeleteSectionDialog'

export interface Course { id: string; title: string }
export interface Section { 
  id: string; 
  name: string; 
  courseId: string;
  course: { title: string }; 
  colorCode: string | null;
  _count: { rosters: number };
  rosteredIds: string[];
  registeredStudents: { universityId: string; name: string; email: string | null }[];
}

interface SectionsManagerProps {
  courses: Course[]
  sections: Section[]
}

export function SectionsManager({ courses, sections }: SectionsManagerProps) {
  const {
    createOpen,
    setCreateOpen,
    newSectionName,
    setNewSectionName,
    newSectionCourse,
    setNewSectionCourse,
    isCreating,
    editOpen,
    setEditOpen,
    editSectionName,
    setEditSectionName,
    editSectionCourse,
    setEditSectionCourse,
    editColorCode,
    setEditColorCode,
    isEditing,
    deleteOpen,
    setDeleteOpen,
    isDeleting,
    handleCreateSection,
    openEditModal,
    handleEditSection,
    openDeleteModal,
    handleDeleteSection
  } = useSectionsManager()

  return (
    <div className="flex flex-col gap-6 px-4 lg:px-6">
      {/* Toolbar */}
      <div className="flex items-center gap-2">
        <CreateSectionDialog 
          open={createOpen}
          onOpenChange={setCreateOpen}
          courses={courses}
          newSectionName={newSectionName}
          setNewSectionName={setNewSectionName}
          newSectionCourse={newSectionCourse}
          setNewSectionCourse={setNewSectionCourse}
          onSave={handleCreateSection}
          isCreating={isCreating}
        />

        <EditSectionDialog 
          open={editOpen}
          onOpenChange={setEditOpen}
          courses={courses}
          editSectionName={editSectionName}
          setEditSectionName={setEditSectionName}
          editSectionCourse={editSectionCourse}
          setEditSectionCourse={setEditSectionCourse}
          editColorCode={editColorCode}
          setEditColorCode={setEditColorCode}
          onSave={handleEditSection}
          isEditing={isEditing}
        />

        <DeleteSectionDialog 
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          onConfirmDelete={handleDeleteSection}
          isDeleting={isDeleting}
        />
      </div>

      <SectionCardGrid 
        sections={sections}
        onOpenEdit={openEditModal}
        onOpenDelete={openDeleteModal}
      />
    </div>
  )
}
