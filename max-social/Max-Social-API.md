**Max-Social API (for Max)**

- Base: `https://<max-social-url>`; header `Authorization: Bearer <ADMIN_TOKEN>` (stored as a Max secret, never in notes).

**Guard (status)**

- `GET /api/status` -> `{ok, problems:[{item,fix}], warnings[], counts, next_posts[]}`
- Max reports only `problems` (item + fix) and "N posts waiting for approval". No weekly report.

**Notes agent: submit a post**

- `POST /api/posts` JSON: `{template, title, source_line, caption, data, facts:[{text, must_appear[], sources[]}]}`
- Templates: `keyfacts`, `checklist`, `timeline`, `didyouknow` (data shapes in `test/samples.mjs`).
- Each fact: 2+ sources from different websites, 1+ primary (imo.org, ilo.org, treaties.un.org, legal.un.org). `must_appear` = exact strings that must be on the page (dates, numbers).
- Every number in the post must appear in some `must_appear`.
- Caption: max 1500 chars, ends with "Share with your crew", no navigator-isle.github.io, no Play internal-test link.
- 400 reply lists `errors` (text too long for the layout, missing sources...). Fix and resend.
- 200 reply: `{id}`. Verification runs in the background.

**Correction loop**

- Verification fails because a note is wrong -> Max tells the Notes agent which fact differs; the Notes agent fixes the note; Max saves cause + fix in its memory; resend the post.

**Other**

- `GET /api/posts`, `GET /api/posts/:id` (checks, hold reasons)
- `POST /api/posts/:id/skip`
