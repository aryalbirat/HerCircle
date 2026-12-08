# HerCircle — Safe Anonymous Health Awareness Community

**HerCircle** is a Reddit-style anonymous health awareness community designed for adolescent girls, combining peer-supported discussions, administrator-verified female health experts, a curated Health Education Library, and three local (zero external AI API) intelligence algorithms.

---

## Key Features by Role

### 1. Community Member (`user`)
- **Ask & Reply Anonymously:** Create questions and post flat 1-level replies without ever exposing a real name or user ID (`authorDisplay: "Anonymous"`).
- **Engagement & Ownership:** Upvote helpful threads, edit or delete your own posts/comments (`isOwner`), and toggle **Request Verified Expert Attention** to route questions into the expert queue.
- **Health Education Library & Safety:** Browse categorized articles, guides, and videos, and flag harmful content via the reporting workflow.

### 2. Verified Health Expert (`expert`)
- **Admin Approval Gate:** Expert registrations enter `pending` status until an administrator verifies their credentials (`qualifications`, `specialty`, `expertiseTags`, `bio`). Pending/rejected accounts cannot post verified replies.
- **Public Educational Guidance:** Verified expert replies are pinned at the top of threads in teal cards showing their name, specialty, and a `Verified Expert` badge.
- **Expert Portal (`/expert`):** Review **Attention Requests** (filterable by **Recommended for Me** via Cosine Similarity), browse the community feed, and track **My Contribution History**.

### 3. Administrator (`admin`)
- **Admin Console (`/admin`):**
  - Live platform KPI overview (`totalUsers`, `approvedExperts`, `pendingExperts`, `openReports`, `totalPosts`, `totalComments`, `resources`, `categories`).
  - **Expert Approvals:** Approve or reject pending expert applications.
  - **Reports & Moderation:** Review flagged posts/comments and delete offending content (with cascading comment & report cleanup), resolve, or dismiss.
  - **Category & Keyword Manager:** Manage discussion topics and keywords that power Algorithm 1.
  - **Health Education Library & User Management:** Create/edit/delete resources and suspend/unsuspend/delete accounts.

---

## Three Local Algorithms (Zero External AI APIs)

Implemented purely in Node.js inside [`backend/utils/algorithms.js`](backend/utils/algorithms.js):

1. **Keyword-Based Post Classification (`classifyPost`):**
   - Matches category `keywords` and names against normalized post title and content using whole-word / plural-tolerant regexes and multi-word phrase matching.
   - Weights title matches **2×** higher than body matches (`+2` vs `+1`), falling back to `"General Wellness"` when no keyword matches.
2. **Cosine Similarity Expert Recommendation (`recommendExperts`):**
   - Builds weighted term-frequency vectors (`Map<token, weight>`) for the post (`title` × 2, `category` × 2, `content` × 1) and each approved expert (`specialty` × 3, `expertiseTags` × 3, `bio` × 1, `qualifications` × 1).
   - Ranks the top 3 matching experts using $\text{similarity}(A, B) = \frac{A \cdot B}{\|A\| \|B\|}$, powering both post detail recommendations and the expert **Recommended for Me** queue.
3. **Time-Decay Popularity Ranking (`computeTrendingScore` / `rankTrendingPosts`):**
   - Ranks the **Trending** feed with:
     $$\text{trendingScore} = \frac{\text{upvoteCount} + 2 \times \text{commentCount} + 1}{(\text{hoursSinceCreated} + 2)^{1.5}}$$

---

## Privacy & Anonymity Architecture

Privacy is enforced strictly at the **API serialization layer** ([`backend/utils/sanitize.js`](backend/utils/sanitize.js)) rather than relying on frontend hiding:
- `sanitizePost()` and `sanitizeComment()` use whitelist construction and **completely omit** `authorId`, `authorRole`, and the raw `upvotes` array from every API response.
- Ownership and upvote state are exposed only as non-identifying booleans (`isOwner`, `hasUpvoted`) computed on the server for the authenticated `req.user`.
- Public expert endpoints and `recommendedExperts` expose only safe professional fields (`_id`, `name`, `specialty`, `qualifications`, `expertiseTags`, `bio`)—never `email`, `username`, `password`, or `isSuspended`.

---

## Local Setup & Running

### Prerequisites
- **Node.js** v18+ and **npm**
- **MongoDB** (local instance or MongoDB Atlas connection string)

### 1. Configure Backend
Create `backend/.env` based on [`backend/.env.example`](backend/.env.example):

```env
MONGODB_URI=mongodb://127.0.0.1:27017/hercircle
JWT_SECRET=replace_with_a_long_random_secret
PORT=8070
```

Install dependencies and seed demo data:

```powershell
cd backend
npm install
npm run seed
npm run dev
```

The backend API runs at `http://localhost:8070`.

### 2. Configure & Start Frontend
In a second terminal:

```powershell
cd frontend
npm install --legacy-peer-deps
npm start
```

The React frontend runs at `http://localhost:3000` (optionally set `REACT_APP_API_URL` in `frontend/.env` if deploying to a non-default backend URL).

---

## Demo Login Credentials (`npm run seed`)

| Role | Email | Password | Status |
|---|---|---|---|
| **Admin** | `admin@hercircle.local` | `Admin@123` | Active |
| **Member** | `maya@hercircle.local` | `Member@123` | Active |
| **Member** | `ananya@hercircle.local` | `Member@123` | Active |
| **Member** | `sara@hercircle.local` | `Member@123` | Active |
| **Expert (Menstrual Health)** | `priya.sharma@hercircle.local` | `Expert@123` | Approved |
| **Expert (Mental Wellness)** | `meera.nair@hercircle.local` | `Expert@123` | Approved |
| **Expert (Nutrition & Body Image)** | `kavita.rao@hercircle.local` | `Expert@123` | Approved |
| **Expert (Adolescent Health)** | `sunita.deshmukh@hercircle.local` | `Expert@123` | Approved |
| **Expert (Pending Approval)** | `pending.expert@hercircle.local` | `Expert@123` | Pending |
