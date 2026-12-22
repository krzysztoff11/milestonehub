# MilestoneHub — Embedded Client Portal & Deliverable Approvals (Works with Whop)

Turn scattered client emails, Loom links, and static Notion trackers into an **embedded client deliverable & sign-off portal** inside your community or agency hub.

Built by **KrisFal Tools** (`KRIS FAL LTD`) with Next.js App Router, Whop iframe authentication (`x-whop-user-token`), Tailwind CSS, and Neon Postgres — engineered with a strict **Zero-PII** architecture (stores only anonymous platform user IDs, project codes, milestone statuses, and sign-off timestamps).

## Key Features
- **1-Click Deliverable Sign-Offs:** Clients inspect Figma, Loom, GitHub PR, or staging links and approve milestones with an immutable timestamped log.
- **Built-In Revision Caps:** Prevent retainer scope creep by tracking revision rounds per deliverable automatically (`1/2`, `2/2`, etc.).
- **Agency Studio & SLA Tracking:** Create, edit, and ship client portals with review SLAs and 1-click **Ready for Review** status transitions.
- **Zero-PII Sign-Off Audit Log:** Exportable JSON audit trail for chargeback defense and retainer accountability without storing client emails or names.
- **Freemium -> Agency Pro ($49/mo):** Free tier includes 1 active portal and up to 6 milestones; Agency Pro unlocks unlimited client portals, unlimited milestones, and audit JSON exports.

## 1st Distribution Move — Open-Source Agency Retainer Milestone Kit (`/templates`)
Import any template below directly into MilestoneHub via **Agency Studio → Import JSON**:
1. [`templates/agency-retainer-monthly.milestonehub.json`](templates/agency-retainer-monthly.milestonehub.json) — Monthly Growth Retainer Sprint Cycle
2. [`templates/web-design-launch-portal.milestonehub.json`](templates/web-design-launch-portal.milestonehub.json) — Web Design & Conversion Launch Portal
3. [`templates/video-editing-content-pod.milestonehub.json`](templates/video-editing-content-pod.milestonehub.json) — Short-Form Content Pod Retainer Batch
4. [`templates/saas-mvp-build-sprint.milestonehub.json`](templates/saas-mvp-build-sprint.milestonehub.json) — Productized SaaS & Automation Build Sprint

### Quick Setup on Whop + Vercel Hobby (£0/mo)
1. Push this directory to a GitHub repo and import it on **Vercel Hobby** ($0/mo).
2. Connect a free **Neon Postgres** database (`DATABASE_URL`) — tables `mh_projects` and `mh_approvals` auto-initialize on first request (falls back gracefully to local JSON when `DATABASE_URL` is unset).
3. Configure Whop Developer App paths:
   - **Base URL:** `https://<your-vercel-domain>`
   - **Experience path:** `/experiences/[experienceId]`
   - **Dashboard path:** `/dashboard/[companyId]`
   - **Discover / Demo path:** `/discover`
4. Set environment variables:
```env
WHOP_API_KEY=...
NEXT_PUBLIC_WHOP_APP_ID=...
NEXT_PUBLIC_WHOP_COMPANY_ID=...
NEXT_PUBLIC_WHOP_PRO_PRODUCT_ID=...
DATABASE_URL=postgresql://...
```

## Local Development
```bash
npm install
npm run dev
```
Open `http://localhost:3000/discover` for an instant interactive preview.

## License
MIT — KrisFal Tools (`KRIS FAL LTD`).
