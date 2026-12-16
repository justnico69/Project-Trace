# TRACE Portal - A Web App for Controlled Quiz Taking and Managing Student Scores/Info

## Tech Stack Used

- NextJS
- Supabase

## Why I Built TRACE Portal

I am building this platform with two primary goals in mind:

1. **For the Students (Empowering Critical Thinking):** I want to provide a secure environment that encourages students to rely on their own critical thinking rather than becoming overly dependent on AI. Having been in their shoes, my goal is to help them appreciate programming by familiarizing them with logic and capabilities, rather than just rote memorization of syntax.
2. **For the Instructor (Actionable Insights):** I needed a tool that allows me to easily create diverse quizzes, seamlessly monitor student performance in real-time, and track long-term academic progress without administrative overhead.

---

## The TRACE Workflow: A Start-to-Finish Demo

Below is a walkthrough of TRACE Portal in action, navigating through the platform from course setup to live assessments and final grading.

### Phase 1: Course & Instructor Setup (Instructor POV)

_Setting the stage for the semester. The instructor logs in to manage their assigned sections and students._

![All Sections](images/AllSections.png)
_Viewing managed course sections._

![Roster Management](images/Roster.png)
_Managing the student roster for the semester._

![Instructor Calendar](images/CalendarInstructor.png)
![Instructor Goals](images/GoalsInstructor.png)
_Checking the schedule and tracking weekly teaching hour goals._

---

### Phase 2: Content Creation (Instructor POV)

_The instructor prepares the assessments before class using various pedagogical templates._

![Classwork Overview](images/Classwork.png)
_Overview of class materials and upcoming tasks._

![Quiz Templates](images/QuizTemplates.png)
![Create Quiz Template](images/CreateQuizTemplate.png)
_Creating the foundation for a new quiz._

![Import JSON Questions](images/ImportJSONQuestions.png)
_Bulk importing questions securely to save time._

**Interactive Template Types:**
![Multiple Choice Template](images/MultipleChoiceTemplate.png)
![Parson's Problem Template](images/Parson'sProblemTemplate.png)
![Debugging Template](images/DebuggingTemplate.png)
_TRACE supports multiple question formats to test different levels of comprehension without relying on rote memorization._

---

### Phase 3: Launching the Live Session (Instructor POV)

_Class begins. The instructor initiates a secure, real-time assessment environment._

![Configure Live Session](images/ConfigureLiveSession.png)
_Setting up the parameters for the day's live session._

![Secure Exam Protocol](images/SecureExamProtocol.png)
_Enabling the Secure Exam Protocol to ensure academic integrity (disabling AI tools and preventing tab switching)._

![Live Session Active](images/LiveSessionActive.png)
_The session is now live and broadcasting to students._

![Live Session & Roll Call](images/LiveSessionQuizAndRollCall.png)
_The instructor manages attendance (Roll Call) while keeping an eye on the active quiz._

![Deploy Quiz](images/DeployQuiz.png)
![Timer Settings](images/TimerSettingsQuiz.png)
_Finalizing the quiz deployment and configuring strict time limits._

---

### Phase 4: The Student Experience (Student POV)

_Switching to the student's perspective as they participate in the live session._

![Student Calendar](images/CalendarStudentUI.png)
_The student logs in and checks their schedule._

![Live Session Tab](images/StudentQuizzesTabLiveSession.png)
![Available Quiz](images/StudentAvailableQuiz.png)
_The student sees the live session and quiz become available in real-time._

![Prep Flashcard](images/StudentPrepFlashcard.png)
_Reviewing a quick study flashcard right before entering the quiz._

![Full Screen Quiz](images/FullScreenQuiz.png)
_The student enters the locked-down, full-screen exam environment._

**Answering Questions (Critical Thinking over Memorization):**
![Parson's Quiz UI](images/Parson'sQuizUI.png)
![Debugging Quiz UI](images/DebuggingQuizUI.png)
_Students interact with code blocks directly, solving Parson's problems and debugging logic._

![Suspicious Activity Detected](images/SuspicionActivityDetectedCard.png)
_Security in Action: If a student attempts to bypass the protocol or switch tabs, the system triggers a warning._

![Quiz Submitted](images/QuizSubmittedCard.png)
_The student successfully completes and submits their quiz._

---

### Phase 5: Post-Session Review & Grading (Instructor & Student POV)

_The session concludes, and the data is aggregated automatically._

**Instructor POV:**
![Submissions](images/Submissions.png)
_Reviewing the incoming submissions from the live session._

![Session History](images/SessionHistory.png)
_The live session is ended and securely archived in the history logs._

![Gradebook](images/GradeBook.png)
_The instructor reviews the automatically computed, weighted grades for the entire class._
Click a student in the instructor gradebook to see every deployed activity, whether that student submitted it, and the score when available. The same dialog lets instructors submit optional Midterm or Final feedback; students see the feedback once that period is posted. Students also see activities they did not submit or submitted with a zero score. Posted grades can be revised with **Edit** and saved as corrections without requiring a second post.
In Classwork, instructors can change a deployed activity from Midterm to Final (or back). This reclassifies it in student activity summaries and lets the instructor choose a matching Gradebook column.

**Student POV:**
![Student Grades](images/GradesStudentUI.png)
_The student checks their final grade and performance for the assessment._
