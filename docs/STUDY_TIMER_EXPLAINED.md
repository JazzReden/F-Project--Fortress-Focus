<!-- Explains the Study Timer feature end-to-end (screens, folder tree, click-by-click table, file walkthrough, and Q&A) so a student can present it clearly. -->
# Study Timer Feature — Explained

## 1. The Three Screens

```mermaid
flowchart LR
    SETUP["1. SETUP\nPick subject, set minutes,\nBegin Quest"] -->|Click Begin Quest\nPOST /api/sessions/start| ACTIVE["2. ACTIVE QUEST\nmm:ss countdown,\nPause/Resume, Give Up"]
    ACTIVE -->|Timer hits 00:00\nPOST /api/sessions/{id}/complete| COMPLETE["3. QUEST COMPLETE\n+Knowledge earned,\nClaim Reward"]
    ACTIVE -->|Click Give Up -> Confirm\nPOST /api/sessions/{id}/abandon| SETUP
    COMPLETE -->|Click Claim Reward\nGET /api/sessions/today| SETUP
```

---

## 2. Folder Tree

```text
fortressfocus_frontend/src/features/study-timer/
├── StudyTimerPage.jsx          (owns all state, API calls, and screen switching)
├── constants.js                (MIN_MINUTES, MAX_MINUTES, STEP_MINUTES, DEFAULT_MINUTES, DAILY_QUEST_LIMIT)
├── studyTimer.css              (scoped under .study-timer with st- prefixes)
├── api/
│   └── studyApi.js             (all fetch() calls + CURRENT_USER_ID)
├── Header/
│   └── Header.jsx              (Study Hall label + Knowledge and Day Streak chips)
├── MainContent/
│   ├── MainContent.jsx         (wraps SubjectForm, SubjectList, and Tome)
│   ├── Tome.jsx                (static decorative "Laws of Focus" panel)
│   ├── SubjectForm/
│   │   ├── SubjectForm.jsx     (add-subject form)
│   │   └── AddBtn.jsx          (submit button)
│   ├── SubjectList/
│   │   └── SubjectList.jsx     (renders SubjectItem rows or empty message)
│   └── SubjectItem/
│       ├── SubjectItem.jsx     (select, inline edit, save, cancel, delete row)
│       ├── EditBtn.jsx         (pencil icon button)
│       ├── DeleteBtn.jsx       (trash icon button)
│       ├── CheckBtn.jsx        (Save button during edit)
│       └── CancelBtn.jsx       (Cancel button during edit)
├── QuestControl/
│   ├── QuestLength/
│   │   ├── QuestLength.jsx     (- / minutes / + selector)
│   │   └── Questbtn.jsx        (- or + button)
│   ├── BeginQuest/
│   │   ├── BeginQuest.jsx      (Begin Quest button + error display)
│   │   └── Beginbtn.jsx        (primary button)
│   └── DailyProgress/
│       └── Progress.jsx        ("X / Y quests today")
├── ActiveQuest/
│   └── ActiveQuest.jsx         (mm:ss countdown, Pause/Resume, Give Up confirm)
└── QuestComplete/
    └── QuestComplete.jsx       (+Knowledge badge and Claim Reward button)

fortressfocus_backend/src/main/java/com/css/fort/
├── entities/
│   ├── SessionStatus.java      (ACTIVE, COMPLETED, ABANDONED)
│   ├── StudySubject.java       (table: study_subjects)
│   └── StudySession.java       (table: study_sessions)
├── repo/
│   ├── StudySubjectRepository.java
│   └── StudySessionRepository.java
├── service/
│   ├── StudySubjectService.java
│   └── StudySessionService.java
└── controller/
    ├── StudySubjectController.java
    └── StudySessionController.java
```

---

## 3. Click-by-Click Table

| What I click | Handler that runs | What changes on screen | What the backend does |
|---|---|---|---|
| **Page opens** | `useEffect` (`loadInitialData`) | Loads saved subjects, `X / Y quests today`, and Knowledge chip | `GET /api/subjects?userId=` & `GET /api/sessions/today?userId=` |
| **Add** | `handleAddSubject` | Appends the new subject, selects it, clears input (or shows error if blank/duplicate) | `POST /api/subjects` inserts into `study_subjects` |
| **Subject name** | `handleSelectSubject` | Highlights the clicked subject (or deselects if clicked again) | None (UI selection only) |
| **Edit (pencil icon)** | `handleEditSubject` | Turns that subject row into a text input with Save / Cancel buttons | None |
| **Save (while editing)** | `handleSaveSubject` | Updates the subject name in the list and exits edit mode | `PUT /api/subjects/{id}` updates `study_subjects` |
| **Cancel (while editing)** | `handleCancelEdit` | Discards unsaved text and returns the row to normal | None |
| **Delete (trash icon)** | `handleDeleteSubject` | Removes the subject from the list | `DELETE /api/subjects/{id}?userId=` deletes from `study_subjects` |
| **`-` / `+`** | `handleDecreaseMinutes` / `handleIncreaseMinutes` | Changes quest length by 5 min (between 5 and 120) | None |
| **Begin Quest** | `handleBeginQuest` | Validates subject + daily limit, switches `screen` to `"active"`, starts `mm:ss` countdown | `POST /api/sessions/start` abandons any old `ACTIVE` session and inserts a new `ACTIVE` row |
| **Pause / Resume** | `handleTogglePause` | Freezes or resumes the `setInterval` countdown | None |
| **Give Up → Confirm** | `handleGiveUp` | Stops timer and returns `screen` to `"setup"` with 0 Knowledge | `POST /api/sessions/{id}/abandon` marks `ABANDONED`, sets `endTime`, awards `0` |
| **Timer hits `00:00`** | `useEffect` (`finishQuest`) | Switches `screen` to `"complete"` and shows `+X Knowledge` | `POST /api/sessions/{id}/complete` verifies elapsed time, marks `COMPLETED`, adds Knowledge to `Materials` |
| **Claim Reward** | `handleClaimReward` | Returns `screen` to `"setup"` with updated Knowledge chip & daily count | `GET /api/sessions/today?userId=` refreshes latest count and balance |

---

## 4. File-by-File Walkthrough (In Presentation Order)

1. **`constants.js`** — Start here to show the rules in one place (`5–120` min, `5` min steps, `25` min default, `6` quests/day).
2. **`studyApi.js`** — Explain that all `fetch()` calls live here, using `VITE_API_URL` and `CURRENT_USER_ID = 1` (with the `TODO` for auth token integration).
3. **`StudyTimerPage.jsx`** — The brain of the frontend. It holds `screen`, `subjects`, `minutes`, `secondsLeft`, `activeSessionId`, `completedToday`, and `knowledge`, and passes handlers down as props.
4. **`Header/Header.jsx`** — Shows the `Study Hall` header and the `Knowledge` and `Day Streak` chips.
5. **`MainContent/` (`SubjectForm`, `SubjectList`, `SubjectItem`, `Tome`)** — Handles subject CRUD on the left and displays the static `Laws of Focus` Tome on the right.
6. **`QuestControl/` (`QuestLength`, `BeginQuest`, `Progress`)** — Controls quest minutes, validates and starts the quest, and shows daily progress.
7. **`ActiveQuest.jsx` & `QuestComplete.jsx`** — The countdown screen (with Pause/Resume and Give Up confirmation) and the reward screen.
8. **Backend (`entities/` → `repo/` → `service/` → `controller/`)**:
   - `StudySubject` & `StudySession` + `SessionStatus` define the MySQL tables.
   - `StudySubjectRepository` & `StudySessionRepository` talk to MySQL via Spring Data JPA.
   - `StudySubjectService` & `StudySessionService` enforce all rules (blank subject, daily limit, server-side time check, `calculateKnowledgeEarned`, abandon = 0, and updating `user.getMaterials().addKnowledge(...)`).
   - `StudySubjectController` & `StudySessionController` expose the `/api/subjects` and `/api/sessions` REST endpoints.

---

## 5. Short Q&A

- **Why does `StudyTimerPage` hold all the state?**
  Because multiple child components need the same data—for example, `SubjectList` needs the selected subject, `BeginQuest` checks if a subject is selected, `Header` shows the Knowledge chip, and `QuestComplete` updates it. Keeping state in the parent (`StudyTimerPage`) gives a single source of truth and makes data flow easy to trace.
- **Why does the server verify elapsed time on complete?**
  Never trust the browser alone. A user could edit JavaScript or call `/complete` early with `curl`/`Postman`. By checking `now - startTime >= durationSeconds` on the server, Knowledge can only be earned after real study time has passed.
- **Why do abandoned sessions earn nothing?**
  FortressFocus rewards *completed* focus sessions. If you quit early, `abandonSession` marks the row `ABANDONED`, sets `knowledgeEarned = 0`, and never touches `Materials`, so there is no partial-reward exploit.
