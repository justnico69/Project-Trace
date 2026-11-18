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
*Setting the stage for the semester. The instructor logs in to manage their assigned sections and students.*

![All Sections](images/AllSections.png)
*Viewing managed course sections.*

![Roster Management](images/Roster.png)
*Managing the student roster for the semester.*

![Instructor Calendar](images/CalendarInstructor.png)
![Instructor Goals](images/GoalsInstructor.png)
*Checking the schedule and tracking weekly teaching hour goals.*

---

### Phase 2: Content Creation (Instructor POV)
*The instructor prepares the assessments before class using various pedagogical templates.*

![Classwork Overview](images/Classwork.png)
*Overview of class materials and upcoming tasks.*

![Quiz Templates](images/QuizTemplates.png)
![Create Quiz Template](images/CreateQuizTemplate.png)
*Creating the foundation for a new quiz.*

![Import JSON Questions](images/ImportJSONQuestions.png)
*Bulk importing questions securely to save time.*

**Interactive Template Types:**
![Multiple Choice Template](images/MultipleChoiceTemplate.png)
![Parson's Problem Template](images/Parson'sProblemTemplate.png)
![Debugging Template](images/DebuggingTemplate.png)
*TRACE supports multiple question formats to test different levels of comprehension without relying on rote memorization.*

---

### Phase 3: Launching the Live Session (Instructor POV)
*Class begins. The instructor initiates a secure, real-time assessment environment.*

![Configure Live Session](images/ConfigureLiveSession.png)
*Setting up the parameters for the day's live session.*

![Secure Exam Protocol](images/SecureExamProtocol.png)
*Enabling the Secure Exam Protocol to ensure academic integrity (disabling AI tools and preventing tab switching).*

![Live Session Active](images/LiveSessionActive.png)
*The session is now live and broadcasting to students.*

![Live Session & Roll Call](images/LiveSessionQuizAndRollCall.png)
*The instructor manages attendance (Roll Call) while keeping an eye on the active quiz.*

![Deploy Quiz](images/DeployQuiz.png)
![Timer Settings](images/TimerSettingsQuiz.png)
*Finalizing the quiz deployment and configuring strict time limits.*

---

### Phase 4: The Student Experience (Student POV)
*Switching to the student's perspective as they participate in the live session.*

![Student Calendar](images/CalendarStudentUI.png)
*The student logs in and checks their schedule.*

![Live Session Tab](images/StudentQuizzesTabLiveSession.png)
![Available Quiz](images/StudentAvailableQuiz.png)
*The student sees the live session and quiz become available in real-time.*

![Prep Flashcard](images/StudentPrepFlashcard.png)
*Reviewing a quick study flashcard right before entering the quiz.*

![Full Screen Quiz](images/FullScreenQuiz.png)
*The student enters the locked-down, full-screen exam environment.*

**Answering Questions (Critical Thinking over Memorization):**
![Parson's Quiz UI](images/Parson'sQuizUI.png)
![Debugging Quiz UI](images/DebuggingQuizUI.png)
*Students interact with code blocks directly, solving Parson's problems and debugging logic.*

![Suspicious Activity Detected](images/SuspicionActivityDetectedCard.png)
*Security in Action: If a student attempts to bypass the protocol or switch tabs, the system triggers a warning.*

![Quiz Submitted](images/QuizSubmittedCard.png)
*The student successfully completes and submits their quiz.*

---

### Phase 5: Post-Session Review & Grading (Instructor & Student POV)
*The session concludes, and the data is aggregated automatically.*

**Instructor POV:**
![Submissions](images/Submissions.png)
*Reviewing the incoming submissions from the live session.*

![Session History](images/SessionHistory.png)
*The live session is ended and securely archived in the history logs.*

![Gradebook](images/GradeBook.png)
*The instructor reviews the automatically computed, weighted grades for the entire class.*

**Student POV:**
![Student Grades](images/GradesStudentUI.png)
*The student checks their final grade and performance for the assessment.*
