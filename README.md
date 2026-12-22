# Application Radar

[![CI](https://github.com/nexflowdx/application-radar/actions/workflows/ci.yml/badge.svg)](https://github.com/nexflowdx/application-radar/actions/workflows/ci.yml)

**English** · [Português (Brasil)](README.pt-BR.md)

A mobile-first dashboard for tracking job applications and freelance proposals. It distinguishes progress, rejection, and silence instead of treating them as the same outcome. I use it every day to stay organized across my own selection processes; the public demo runs entirely on **fictional data** and does not connect to job boards or email accounts.

## Video demo

[![Application Radar video demo cover. Built with AI using Dot.](media/Application_Radar_Cover_EN.jpg)](https://github.com/nexflowdx/application-radar/blob/main/media/Application_Radar_Demo_EN.mp4)

[Watch the demo (31 seconds, English)](https://github.com/nexflowdx/application-radar/blob/main/media/Application_Radar_Demo_EN.mp4) · [Download MP4](https://github.com/nexflowdx/application-radar/raw/refs/heads/main/media/Application_Radar_Demo_EN.mp4)

## How this project started

I wanted to speed up my job applications and freelance search without losing track of what I had already sent. I came up with the idea and used AI through **Dot** to build the app. I started with a skill to define the workflow before choosing a stack or asking for a dashboard.

Reading Chip Huyen’s [*AI Engineering: Building Applications with Foundation Models*](https://www.oreilly.com/library/view/ai-engineering/9781098166298/ch05.html) made a big difference in how I designed the skill. I used Chapter 5, “Prompt Engineering,” starting on page 211 of the [Brazilian edition](https://s3.novatec.com.br/sumarios/sumario-9788575229965.pdf#page=5), as a reference while drafting and refining the skill’s instructions.

### What I put in the skill

1. **Where and when to look.** I planned three checks a day, at 9 a.m., 1 p.m., and 6 p.m. São Paulo time. The job search covered LinkedIn, Gupy, Remotar, and Himalayas. The freelance search covered 99Freelas, Upwork, Fiverr, and Workana.
2. **How to screen opportunities.** Check whether they're open, compare requirements with skills and experience I can actually show, verify pay and location when possible, and avoid duplicates. Keep anything unclear for review instead of guessing.
3. **What to record.** Keep the source, submission, and each confirmed change of stage. Mark blocked or unverified platforms separately from those checked without results.
4. **What to review weekly.** Compare responses and progress by platform, look at which skills clients are asking for, and pick one improvement to try the following week.

The skill was a separate workflow. The open-source app does not run those searches or send applications.

### From the skill to the first prototype

I chose the mobile-first layout and React for the interface, with a Worker handling the API. I originally wanted PostgreSQL, but it wasn't available in the Dot setup I was using. I went with Cloudflare D1 instead, and the public demo also runs locally with SQLite. In about 10 minutes, I had a first working version and had tried it myself. I was happy with how it fit my actual routine. The public repo and documentation came later.

## Why a web dashboard?

A spreadsheet is useful for auditing records and editing them in bulk. On a phone, switching tabs and filtering rows makes it harder to answer three basic questions: **What did I submit? What moved forward? Which platforms still need checking?** The dashboard puts those answers near the top. Date, opportunity type, source, and status filters keep the list and its metrics in sync. The timeline records events separately from the latest status.

## Run the demo

You need **Node.js 24 or newer** and npm.

```sh
git clone https://github.com/nexflowdx/application-radar.git
cd application-radar
npm ci
npm test
npm start
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173). The local server listens only on loopback and stores the sample data in an ignored SQLite file. You do not need a Cloudflare account to run it.

Try filtering by **Gupy** in the sample week. One application moved forward before it was rejected. Its latest status is **Rejected**, but its earlier progress is still visible in the timeline.

## Architecture and trade-offs

```mermaid
flowchart LR
    Browser["Browser · React"] -->|"GET /api/snapshot"| Worker["Worker · HTTP and data access"]
    Worker -->|"Parameterized SQL · cloud"| D1["Cloudflare D1"]
    Worker -->|"Same data contract · local"| SQLite["SQLite"]
    Worker -->|"HTML, CSS, JS and icons"| Browser
```

| Decision | Why it fits | Trade-off |
| --- | --- | --- |
| **React and JavaScript** | Shared filter state drives the list, timeline, and metrics without reloading the page. | More tooling than plain HTML, but no client-side router is needed. |
| **Mobile-first layout** | Key numbers appear first, with the list and coverage below. No wide spreadsheet to scroll sideways. | Good for monitoring, not bulk editing. |
| **Cloudflare Worker** | Serves the app and keeps database access on the server. The browser never handles database credentials. | The demo does not include sign-in. Real records need access control before deployment. |
| **D1 in the cloud, SQLite locally** | SQL models applications and events without running a separate PostgreSQL server. The local demo uses the same API shape. | The local adapter is not a substitute for testing a cloud deployment. A different backend could preserve the same API contract. |
| **Application status and events are separate** | A rejection does not delete an earlier interview or other step forward. An automated acknowledgment is not progress. | The 14-day rate only compares submissions with a full 14-day observation window. |

The **14-day advancement rate** is the share of eligible submissions that advanced or were accepted within 14 calendar days of submission. A submission is eligible only once 14 days have elapsed by the dashboard's reference date. A blocked or unchecked platform is not reported as having had zero opportunities.

### Project layout

- `app.jsx`, `app.css`: responsive interface and filters.
- `model.mjs`, `model.test.mjs`: dashboard calculations and their tests.
- `worker.mjs`: serves the frontend and the read-only JSON endpoint.
- `schema.sql`: applications, events, platform coverage, and reporting settings.
- `snapshot.json`: fictional demo records.
- `local.mjs`: SQLite adapter for running the demo without Cloudflare.

## Try the Cloudflare D1 setup

Create a **demo database** in your Cloudflare account. Copy `wrangler.example.jsonc` to `wrangler.jsonc` and replace the placeholder database ID with your own. Build the app and apply the schema before starting the Worker locally:

```sh
npm run build
npx wrangler d1 execute radar-demo --local --file=./schema.sql
npx wrangler dev
```

For a hosted deployment, follow the [official Cloudflare D1 setup guide](https://developers.cloudflare.com/d1/get-started/). Use a separate demo database; do not point a public demo at a private database.

## Scope and privacy

The dashboard does not submit applications or proposals, scrape job boards, sync email, or edit records in the UI. The sample database is seeded on its first read. To reload an edited snapshot, start the demo with a fresh local database.

Never commit credentials, résumés, or personal records. Before using real data, put both the site and API behind authentication and authorization.

[MIT License](LICENSE).
