CREATE TABLE "SubmissionFeedback" (
  "id" TEXT NOT NULL,
  "submissionId" TEXT,
  "submissionGroupId" TEXT,
  "comment" VARCHAR(2000) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SubmissionFeedback_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "SubmissionFeedback_target_check" CHECK (
    ("submissionId" IS NOT NULL AND "submissionGroupId" IS NULL)
    OR ("submissionId" IS NULL AND "submissionGroupId" IS NOT NULL)
  ),
  CONSTRAINT "SubmissionFeedback_submissionId_fkey"
    FOREIGN KEY ("submissionId") REFERENCES "Submission"("id")
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "SubmissionFeedback_submissionGroupId_fkey"
    FOREIGN KEY ("submissionGroupId") REFERENCES "SubmissionGroup"("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "SubmissionFeedback_submissionId_key"
  ON "SubmissionFeedback"("submissionId");
CREATE UNIQUE INDEX "SubmissionFeedback_submissionGroupId_key"
  ON "SubmissionFeedback"("submissionGroupId");
