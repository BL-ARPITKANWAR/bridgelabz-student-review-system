# BridgeLabz Student Review System — User Guide

**For:** Main Mentors, Sub Mentors, Practice Heads (PH) and other BridgeLabz employees  
**Application:** https://student-review-frontend.onrender.com  
**Purpose:** One central place to record, review and analyse student performance — replacing the manual Excel review process.

---

## 1. Roles and what you can do

Access is role-based, exactly as defined for the review process:

| Action | Main Mentor | Sub Mentor | PH | Other Employee |
| --- | --- | --- | --- | --- |
| Sign in, view students & reviews | ✅ | ✅ | ✅ | ✅ |
| Add **star ratings** (1–5) | ✅ | ✅ | ❌ | ❌ |
| Add **written comments** | ✅ | ✅ | ✅ | ✅ |
| Edit/delete **your own** reviews | ✅ | ✅ | ✅ | ✅ |
| Edit/delete **someone else’s** reviews | ❌ | ❌ | ❌ | ❌ |
| Add students, update batch/technology | ✅ | ✅ | ✅ | ✅ |
| Delete another user’s account | ✅ | ❌ | ❌ | ❌ |

> Ratings are reserved for mentors. If your role is PH/Other, the rating section is disabled in the review form — this is by design, not an error.

## 2. Getting started

### 2.1 Create your account (Sign up)
1. Open the application and click **Create your account** under the sign-in form (or go to `/signup`).
2. Enter your **full name**, **email address** and a **password of at least 12 characters**.
3. Choose the role that matches your actual BridgeLabz designation:
   - **Main Mentor / Sub Mentor** — if you mentor students and need to rate them.
   - **PH (Practice Head) / Other Employee** — if you provide feedback comments only.
4. Click **Create account**. You are signed in immediately and taken to the Dashboard.
   - If the email is already registered you’ll see *“User with this email already exists.”* — sign in instead, or use a different email.
   - Please choose your role correctly; ask a Main Mentor to correct it if you selected wrongly.

### 2.2 Sign in / sign out
- Sign in with the same email and password. Sessions last **30 minutes**; after that you’ll be returned to the sign-in page with a *“Session expired”* message — simply sign in again, you’ll land back where you were.
- To sign out, use **Sign out** in the left sidebar (bottom) — or *Menu → Sign out* on mobile.

## 3. Dashboard
Your home page at a glance:
- **Totals:** students (active count), reviews recorded (this month), overall mentor-rating average, active students still awaiting a first review.
- **Recent reviews:** the latest five submissions across all reviewers — click any row to open it.
- **Average by parameter:** each rating parameter averaged across all rated reviews.
- Quick actions: **Add student** and **New review**.

## 4. Students

### 4.1 Find a student
- **Students** page → use the search box (matches student **names**; results update as you type, page resets to 1).
- Paginate with **Previous/Next** at the bottom of the table.
- Click a name (or the row arrow) to open the student’s profile.

### 4.2 Add a student
1. **Add student** → enter **full name** (required, 2–100 characters), **batch** (optional, e.g. `Mar-2026-A`) and **technology** (optional, e.g. `Java Full Stack`).
2. **Add student** — you’ll be taken to the new profile, ready for the first review.

### 4.3 Student profile — history & analysis
- Header shows name, batch, technology, active/inactive status and record ID.
- Stat tiles: total reviews, rated reviews, overall average rating, last reviewed date.
- **Consolidated analysis:** every rating parameter averaged across *all* reviewers — use this to spot strengths (high bars) and focus areas (low bars) at a glance.
- **Performance progression:** the student’s overall rating per review over time — use it in mentor/parent discussions to show growth.
- **Review history timeline:** every review, newest first. Click one to read it fully.

### 4.4 Edit, deactivate, reactivate
- **Edit** changes name/batch/technology (review history stays attached).
- **Deactivate student** marks the student inactive (e.g. left the batch). Their history is **preserved** and still visible; use **Reactivate** if they rejoin. Always confirm the dialog — deactivation is recorded immediately for all users.

## 5. Reviews

### 5.1 Create a review
1. From a student profile click **New review** (student pre-selected), or from **Reviews → New review** and pick the student.
2. Set the **review date** (defaults to today; future dates are not accepted).
3. **Mentors (Main/Sub):** rate each parameter 1–5 by clicking stars — Technical Knowledge, Practical Coding, Problem Solving, Learning Ability, Code Quality, Communication, Confidence. Click the selected star again (or *Clear*) to unset it.
4. **Everyone:** add comments in any of the sections — Technical Feedback, Strengths, Areas for Improvement, Soft Skills Feedback, Additional Comments.
5. Submit with at least **one rating or one comment** — an empty review is rejected (with an on-screen explanation).

### 5.2 View a review
- Open any review to see star bars per parameter, all comment sections, reviewer, dates and the linked student summary.
- Reviews by other people are **read-only** for you.

### 5.3 Edit or delete your review
- On **your own** review, use **Edit review** (ratings, comments, date — the student cannot be changed) or **Delete review** (asks for confirmation; deletion is permanent).
- Editing someone else’s review is blocked by the server even if you reach the page — the form opens read-only.

### 5.4 Reviews register
- **Reviews** page lists every review in the system. Filter by student name, batch, student/review ID, or tick **My reviews only**.

## 6. My Profile
- Your name, email, role and account status.
- **Role permissions matrix** — exactly what your role can and cannot do.
- **Service status** — whether the review backend is reachable.
- Link to this user guide. Sign out from here too.

## 7. Doing reviews well (best practices)
- Review **promptly after sessions/assessments** and use the real review date.
- Be specific in comments: name the concept/skill, give an example, and state the next step (“practise X by Friday”) — future you (and analysis) depends on it.
- Mentors: rate **every** parameter you observed; leave unobserved ones unset rather than guessing.
- One review per observation session per reviewer — don’t duplicate an existing review; edit yours if you need to correct it.
- If a student seems off-track, check **Consolidated analysis + Progression** before writing — consistency across reviewers matters more than any single score.

## 8. Troubleshooting

| What you see | What it means / what to do |
| --- | --- |
| “Session expired” on sign-in page | Sessions last 30 minutes. Sign in again — you’ll return to where you were. |
| “Review service unavailable” panel | The backend (free tier) may be waking up — this can take ~1 minute. Wait, then click **Retry**. No data is lost; sign-in stays valid. |
| “Your role is not allowed to submit ratings” | You’re signed in as PH/Other. Remove ratings and submit comments only, or ask a mentor to rate. |
| “You can only update/delete reviews submitted by you” | That review belongs to another reviewer. Ask its author to edit it. |
| “A review must contain ratings, comments, or both” | Add at least one star rating or write a comment, then resubmit. |
| “User with this email already exists” (sign-up) | That email is registered — sign in, or use your BridgeLabz email consistently. |
| “Password must be at least 12 characters” | Choose a longer sign-up password. |
| Page shows an error screen with a reference code | Click **Try again**; if it persists, note the reference and contact your BridgeLabz coordinator. Your saved data is safe. |

## 9. Data, privacy & support
- This is an **internal BridgeLabz system** for authorised mentors/staff. Student records live in one central database — everyone signed in sees the same, current data (refresh/navigation always loads the latest committed state).
- Never share your password. If you forget it, ask a Main Mentor/coordinator to reset your access path (create a new account with a different email if advised).
- Questions or incorrect role/account details: contact your BridgeLabz coordinator or a Main Mentor.

---
*BridgeLabz Student Review System — replacing Excel sheets with one structured, searchable history per student.*
