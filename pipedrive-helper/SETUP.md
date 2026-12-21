# New client company → Pipedrive: setup guide

"New client company" on the Staffing desk (Companies tab) creates the company and its contacts in Pipedrive, owned by Ryan or John. Cost: **$0** (Cloudflare free plan).

How it works: Dashboard → **Cloudflare helper** (`worker.js`) → Pipedrive. The Pipedrive key lives only in Cloudflare. The helper only **creates new** companies, contacts and one note. It never edits or deletes anything already in Pipedrive.

**Never paste keys into chat, GitHub or the dashboard.** They only go into Cloudflare's secret settings.

---

## Part A: the Pipedrive key (about 2 minutes)

Use the key of a **Pipedrive admin** (so it can make Ryan or John the owner).

1. In Pipedrive, sign in as that admin → click your picture (top right) → **Personal preferences → API**.
2. Copy the **API token**. Don't paste it anywhere except Cloudflare (Part B, step 6).

In Pipedrive, "Created by" will show that admin; the **Owner** will be Ryan or John.

## Part B: Cloudflare (about 10 minutes)

Use the same Cloudflare account as the meeting assistant.

1. Sign in at **dash.cloudflare.com**.
2. **Workers & Pages → Create → Create Worker.** Name it `hra-pipedrive` → **Deploy**.
3. **Edit code** → delete everything → paste all of `worker.js` → **Deploy**.
4. Copy the Worker's address, e.g. `https://hra-pipedrive.yourname.workers.dev`.
5. **Settings → Variables and Secrets → Add**. Type **Text** for these:

   | Name | Value |
   |---|---|
   | `FIREBASE_PROJECT_ID` | `hra-dashboard-d8fa9` |
   | `DASHBOARD_ORIGIN` | `https://hrasystemsadmin.github.io` |
   | `ALLOWED_DOMAIN` | `hunterrecruitment.net` |
   | `SUPER_EMAILS` | `jrochin@hunterrecruitment.net` |
   | `OWNER_EMAILS` | `rszymanski@hunterrecruitment.net` (add John's email later, separated by a comma) |

6. Add one more, type **Secret**:

   | Name | Value |
   |---|---|
   | `PIPEDRIVE_TOKEN` | the API token from Part A |

7. Click **Deploy** (or Save and deploy).

## Part C: connect the dashboard (about 2 minutes)

1. In GitHub, open `config.js` → pencil icon (Edit).
2. Find `pipedriveHelper` and paste the Worker address between the quotes:
   `url: "https://hra-pipedrive.yourname.workers.dev"`
3. **Commit changes**. Wait a minute, then refresh the dashboard with Ctrl+F5.

## Adding John later

1. `config.js` → `staffingDesk.ownerEmails` → put John's Pipedrive email next to `"John Shea"`.
2. Cloudflare → `hra-pipedrive` → Settings → `OWNER_EMAILS` → add his email after a comma → Deploy.
3. His email also goes in `staffingDesk.users` (config.js) and the rules list, like Ryan's, so he can see the desk.

## Who can do what

It starts **only for you**. To let Ryan use it: **Super admin → Super J admin → New client company (Pipedrive) → Show**. Hide turns it off again (the helper checks this switch too).

- **Ryan / John** (when shown): create companies owned by themselves.
- **Super J admin**: chooses Ryan or John as owner.
- Anyone else: blocked by the helper, even if they find the address.

If a company with the same name is already in Pipedrive, the form shows it first and only creates a second one if you click **Create anyway**.

The new company appears on the desk right away, and stays linked after the next Pipedrive sync.
