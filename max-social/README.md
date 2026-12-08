**Max-Social: setup (one time, laptop)**

- Needs Node.js (same as Max). Open a terminal in this folder.
- **1. Install:** `npm install`
- **2. Login:** `npx wrangler login`
- **3. Database:** `npx wrangler d1 create max-social` -> copy the `database_id` into `wrangler.toml` (replace PASTE_DATABASE_ID_HERE)
- **4. Tables:** `npx wrangler d1 execute max-social --remote --file=schema.sql`
- **5. Secrets** (typed at the prompt, never in a file or chat):
  - `npx wrangler secret put ADMIN_TOKEN` (make up a long random password)
  - `npx wrangler secret put FB_PAGE_TOKEN` (the Page access token)
- **6. Deploy:** `deploy.bat` (or `npx wrangler deploy`). Note the URL shown.
- **7. Check:** open `https://<your-url>/review` on your phone, enter ADMIN_TOKEN.

**Daily use**

- Max's Notes agent sends content to `POST /api/posts` (see Max-Social-API.md).
- Cron checks one source every 3 minutes. Post goes to Pending (all sources confirmed) or Held (something failed).
- Open `/review`: check the picture and caption, then Approve / Approve anyway / Skip. Approve sends it to Facebook as a scheduled post (Mon / Wed / Fri 8:00 PM Philippine time by template).
- Nothing is posted without your approval.

**First test**

- Approve one post with **Test mode** = 15 (minutes). It appears in Meta Business Suite -> Planner and publishes in 15 min. Delete it there if you do not want it.

**Checks and limits**

- Sources are read as HTML only. PDF-only sources cannot be checked, the post is Held.
- Every number or date in the post must be inside a checked fact (`must_appear`).
- Facebook token errors show in `/api/status` with the fix text.
- Free plan CPU limit: after deploy, look at Workers -> max-social -> Metrics -> CPU time. If verification shows "exceeded CPU", tell me.
- Font: Inter, SIL Open Font License (license in `public/fonts`).

**Tests:** `node --test test/` (layout). Local run: `npx wrangler dev` with `.dev.vars`.
