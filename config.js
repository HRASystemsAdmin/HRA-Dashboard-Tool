/* ==========================================================================
   Hunter Recruitment Advisors · Request Center — configuration
   Edit this file only. Everything else reads from it.
   ========================================================================== */

// The General help form, reused by request types that only need categorizing.
const GENERAL_FIELDS = [
  { name: "subject",     label: "What do you need help with", type: "text",     required: true,  placeholder: "One line summary" },
  { name: "description", label: "Details",                    type: "textarea", required: true,  placeholder: "What's happening, what you've tried, any deadlines" },
  { name: "priority",    label: "How urgent is it",           type: "select",   required: true,  options: ["Normal", "Soon", "Urgent"] }
];

window.HRA_CONFIG = {

  /* 1) Firebase project keys (Firebase console → Project settings → Your apps → Web app).
        Leave apiKey empty to run in DEMO MODE (data stays in this browser only). */
  firebase: {
    apiKey: "AIzaSyCil1W-ab6RniMUIAN_7Ye_q6jOmRc4mFA",
    authDomain: "hra-dashboard-d8fa9.firebaseapp.com",
    projectId: "hra-dashboard-d8fa9",
    storageBucket: "hra-dashboard-d8fa9.firebasestorage.app",
    messagingSenderId: "726901435741",
    appId: "1:726901435741:web:f255b432ef64ecca9a4cb4"
  },

  /* 2) Who can use the tool. Emails are compared in lowercase.
        Keep these lists identical to the ones in firestore.rules —
        the rules are what actually protect the data. */
  admins: [
    "jrochin@hunterrecruitment.net",
    "kcooney@hunterrecruitment.net",
    "aaronwynn@hunterrecruitment.net",
    "jbeadles@hunterrecruitment.net",
    "hsorge@hunterrecruitment.net"
  ],
  // Clients with a "History" button in the Client Pipeline: older records from the weekly hiring spreadsheet
  // (imported by an admin from that button; stored privately in Firebase, never in this public repo).
  // Clients with a History button: the tab names in the weekly hiring spreadsheets. A name only shows the
  // button if that client is in the Client Pipeline, so tabs for clients not on the dashboard do nothing.
  clientHistory: ["S and J Plumbing", "Phoenix Products", "VanderBosch", "Fisher Plumbing", "Barker & Sons",
    "Beyond Wow", "Trust 1 Plumbing", "Metro Electric", "Best Virginia", "JNL Climate Control", "MDC Homes", "ChillTex",
    "Buric Heating and AC", "Mulberry Service - Bio Plumbing", "Zenner & Ritter", "Busbys Heating and AC", "Legendary Electric",
    "Master Electric", "Copeland Home Services", "George Plumbing Co."],

  // Staffing desk (RS4TW · JS4TW). People listed here sign in and see ONLY the Staffing desk.
  // The super admin also sees it. For now it shows sample data; Pipedrive and Workable connect later.
  staffingDesk: {
    enabled: true,
    users: ["rszymanski@hunterrecruitment.net"],
    blockedStates: ["OH", "WA", "ND", "WY"],   // contract work needs state-fund workers' comp here
    // Pipedrive owners for "New client company": name → the email they sign in to Pipedrive with
    ownerEmails: { "Ryan Szymanski": "rszymanski@hunterrecruitment.net", "John Shea": "" }
  },

  // "New client company" on the Staffing desk creates the company in Pipedrive through a Cloudflare helper
  // (see pipedrive-helper/SETUP.md). Paste the helper's address between the quotes, e.g. "https://hra-pipedrive.yourname.workers.dev".
  pipedriveHelper: {
    url: "https://hra-pipedrive.hrasystemsadmin.workers.dev"
  },
  // Super admins (must also be in admins): get the Super admin page to turn tools on/off,
  // see everyone's access and erase archived requests. Keep in sync with firestore.rules → superAdminEmails().
  superAdmins: [
    "jrochin@hunterrecruitment.net",
    "aaronwynn@hunterrecruitment.net",
    "kcooney@hunterrecruitment.net"
  ],
  // Super J admin: one level above super admin. Sees everything and can hide parts of the
  // dashboard from the other super admins (Super admin page → Super J admin). Must also be in superAdmins.
  // Keep in sync with firestore.rules → superJEmails().
  superJAdmins: [
    "jrochin@hunterrecruitment.net"
  ],
  members: [
    "jomohundro@hunterrecruitment.net",
    "mwhitmyer@hunterrecruitment.net",
    "kosteen@hunterrecruitment.net",
    "jwhittle@hunterrecruitment.net",   // Jennifer Whittle
    "sbirk@hunterrecruitment.net"       // Suzy Birk
  ],

  /* 3) Attachments. Files are saved inside Firestore, so the free Firebase plan works
        (about 1 GB total). Photos and screenshots are compressed automatically. */
  attachments: {
    maxFiles: 8,
    maxSizeMB: 5
  },

  /* 4) Email for request types with "emailTo".
        method "outlook": after sending, the person's email app (Outlook) opens with
        the email already filled in; they check it and click Send. No setup needed.
        method "emailjs": sends automatically through EmailJS (fill in the keys below;
        setup is in README.md). */
  email: {
    method: "outlook",
    siteUrl: "",       // optional, e.g. "https://your-username.github.io/request-center/"

    publicKey: "",
    serviceId: "",
    templateId: ""
  },

  /* 5) Tile groups. Request types with the same "group" share one tile on the home
        screen; clicking it first asks which kind of request it is. */
  groups: {
    phone: {
      label: "Phone Queues",
      blurb: "Add members to a queue or set up a new one.",
      icon: "phone",
      question: "What do you need?"
    }
  },

  /* 6) Request types. To add a new one, copy a block and change it.
        group: puts the type under a shared tile (see groups above).
        adminOnly: true shows the type to admins only.
        adminTab: gives the type its own admin tab instead of the main Admin queue.
        Field types: text, email, url, tel, textarea, date, select (options),
        chips (multi-select pills), checks (checkboxes; "locked" ones are always on),
        picker (collapsible section: add items one at a time; items with "options" ask for a value),
        heading (a section title inside the form).
        showIf: { field, equals } only shows a field when another field has that value.
        suggestions: [...] offers typing suggestions on a text field. */
  requestTypes: {
    phone_queue: {
      keywords: ["phone queue", "call queue", "add to queue", "add to the queue", "add member", "queue member", "zoom queue", "queue"],
      group: "phone",
      label: "Add members to a queue",
      short: "Add members",
      blurb: "Get someone added to an existing call queue.",
      icon: "userplus",
      fields: [
        { name: "queueName",   label: "Phone queue name",             type: "text",     required: true,  placeholder: "e.g. HRA Recruiting" },
        { name: "members",     label: "Who should be added",          type: "text",     required: true,  placeholder: "Full name(s), separated by commas" },
        { name: "emails",      label: "Their work email(s)",          type: "text",     required: true,  placeholder: "name@yourcompany.com" },
        { name: "notes",       label: "Anything else we should know", type: "textarea", required: false, placeholder: "Which queue, temporary access, etc." }
      ],
      // Shown on every ticket of this type (for whoever handles it). Edit the lines as needed.
      standardInfo: [
        { label: "Permissions", lines: [["Voicemail", "Access, Delete, Share"], ["Call Recording", "Access, Download"]] }
      ],
      title: (d) => `Add ${d.members || "member"} to ${d.queueName || "a phone queue"}`
    },

    new_phone_queue: {
      keywords: ["new queue", "new phone queue", "create a queue", "create queue", "set up a queue", "queue for a client"],
      group: "phone",
      label: "Create a new phone queue",
      short: "New queue",
      blurb: "Set up a new call queue for a client.",
      icon: "queue",
      fields: [
        { name: "clientName", label: "Client name",        type: "text",     required: true,  placeholder: "Company name" },
        { name: "address",    label: "Address",            type: "text",     required: true,  placeholder: "Street, city, state, ZIP" },
        { name: "website",    label: "Website",            type: "url",      required: false, placeholder: "https://" },
        { name: "areaCode",   label: "Area code",          type: "tel",      required: true,  placeholder: "e.g. 512" },
        { name: "timeZone",   label: "Time zone",          type: "select",   required: true,
          options: ["Eastern (ET)", "Central (CT)", "Mountain (MT)", "Arizona (MST, no DST)", "Pacific (PT)", "Alaska (AKT)", "Hawaii (HT)", "Other"] },
        { name: "users",      label: "Users (full names)", type: "textarea", required: true,  placeholder: "One name per line" },
        { name: "neededBy",   label: "Needed by",          type: "date",     required: true }
      ],
      title: (d) => `New phone queue for ${d.clientName || "client"}`
    },

    new_employee: {
      keywords: ["new employee", "new hire", "onboard", "onboarding", "new team member", "hiring someone", "start date"],
      adminOnly: true,
      adminTab: { id: "newhires", label: "New employees", short: "New hires", blurb: "Onboarding requests, kept separate from the main queue." },
      label: "New employee request",
      blurb: "Set up accounts and access for someone joining.",
      icon: "userplus",
      emailTo: "jroching@hunterrecruitment.net",
      fields: [
        { name: "fullName",          label: "New employee name",            type: "text",     required: true,  placeholder: "First and last name" },
        { name: "startDate",         label: "Start date",                   type: "date",     required: true },
        { name: "phone",             label: "Phone number",                 type: "tel",      required: false },
        { name: "address",           label: "Address",                      type: "text",     required: false, placeholder: "Street, city, state, ZIP" },
        { name: "personalEmail",     label: "Personal email address",       type: "email",    required: true,  placeholder: "name@gmail.com" },
        { name: "title",             label: "Title",                        type: "text",     required: true },
        { name: "manager",           label: "Manager",                      type: "text",     required: true },
        { name: "department",        label: "Department",                   type: "select",   required: true,
          options: ["Recruiting", "Recruiting Contractor (US)", "OSC", "Third Party OSC", "Sales", "Marketing", "Executive"] },
        { name: "country",           label: "Country of physical location", type: "text",     required: true,
          suggestions: ["United States", "Mexico", "Argentina", "Philippines", "South Africa"] },
        { name: "roleType",          label: "Type of role",                 type: "select",   required: true,  blank: true,
          options: ["FT Employee", "Contractor", "Third Party Contractor"] },
        { name: "thirdPartyCompany", label: "Third party company name",     type: "text",     required: true,
          showIf: { field: "roleType", equals: "Third Party Contractor" } },
        { name: "hraEmail",          label: "HRA email address",            type: "text",     required: true,  placeholder: "first.last@hunterrecruitment.net" },
        { name: "itNotes",           label: "IT notes",                     type: "textarea", required: false },

        { type: "heading", label: "Access and systems", hint: "Open a section and add only what this person needs. Only what you add is sent." },

        { name: "equipment", label: "Equipment Requirements", type: "picker", addLabel: "Add equipment",
          items: ["Laptop"] },
        { name: "license", label: "License Type", type: "picker", addLabel: "Add a license",
          items: [
            { name: "Microsoft License Type", options: ["Microsoft 365 Business Basic", "Microsoft 365 Business Standard", "Microsoft 365 Business Premium"] },
            "Power BI"
          ] },
        { name: "remoteDesktop", label: "Remote Desktop Access", type: "picker", addLabel: "Add remote access",
          items: ["Blue Agent Access"] },
        { name: "extraApps", label: "Extra Applications", type: "picker", addLabel: "Add an application",
          items: ["Zoom", "Windows App", "Favorites"] },
        { name: "systemAccess", label: "System User Access", type: "picker", addLabel: "Add system access",
          items: [
            { name: "Zoom User Group", options: ["Zoom", "Accounting", "Administrative", "Paused Users", "Prince / Unified", "Recruiting"] },
            { name: "Zoom Licenses", options: ["Zoom Workplace Enterprise Premier with US/CA Unlimited & Zoom Revenue Accelerator Essentials", "Zoom Workplace Enterprise Premier with US/CA Unlimited", "Zoom Revenue Accelerator Essentials"] },
            "Zoom HRA Recruiting Call Queue",
            "Zoom Channels (Recruiter 101/911, Yea You, HRA Random, HRA Company Celebration)",
            { name: "Udemy", options: ["Account Manager", "Leadership", "Recruiter"] },
            { name: "JazzHR", options: ["Recruiting Role: Recruiting Administrator", "Accounts Portal Role: Administrator"] },
            { name: "Workable", options: ["Account Manager: Super Admin", "Recruiter: Recruiting : Admin"] },
            { name: "Indeed", options: ["Limited", "Admin"] },
            "Jeanie / Classet"
          ] },
        { name: "distributionGroups", label: "Distribution Groups", type: "picker", addLabel: "Add a distribution group",
          items: ["ALL CONTRACT EE", "All EE", "All FT EE", "Contract Request Group", "Executive Team", "Leadership Team", "Management Team", "Recruiting Management Team", "Recruiting Team", "Sales Team"] },
        { name: "teamsGroups", label: "Team & Microsoft 365 Groups", type: "picker", addLabel: "Add a group",
          items: ["All Company", "Employee Archive", "Hunter Recruitment", "INKY-Exclude", "INKY-Journaling", "INKY-Users", "JazzHR Data Hub", "Marketing Group", "Recordings (Zoom)"] },
        { name: "securityGroups", label: "Security Groups", type: "picker", addLabel: "Add a security group",
          items: ["Accounting SG", "All Contract EE SG", "All EE SG", "All FT EE SG", "All Licensed & Enabled Users (Excluding Admins)", "All Users", "Argentina Employees", "Azure Requests", "DocusignSSO", "Executive Team SG", "External Users MFA", "Human Resources SG", "Leadership SG", "Management SG", "Marketing SG", "Mexico Employees", "New User Group for Onboarding", "OSC Recruiting SG", "Philippine Employees", "Recruiting Management SG", "Recruiting SG", "Sales SG", "South Africa Employees"] },
        { name: "sharedEmail", label: "Shared Email Access", type: "picker", addLabel: "Add a shared mailbox",
          items: ["HRA Candidate", "HRA Canva (Everyone)", "HRA Corp", "HRA Manufacturing", "HRA Marketing", "HRA Recruiting (Account Managers & Up)", "HRA Sales", "HRA Workable", "HRA1 (Account Managers & Up)", "HRA2 (Account Managers & Up)", "HRA3 (Account Managers & Up)", "HRA4 (Account Managers & Up)", "HRA5 (Account Managers & Up)", "Blue Agent Calendar Access", "Market Analysis (Account Managers & Up)", "Unified Prince"] }
      ],
      title: (d) => `New employee: ${d.fullName || "new hire"}`
    },

    jeanie: {
      keywords: ["jeanie", "classet"],
      label: "Jeanie / Classet",
      blurb: "Help with the Jeanie or Classet recruiting assistant.",
      icon: "bot",
      fields: GENERAL_FIELDS,
      title: (d) => d.subject || "Jeanie / Classet"
    },

    indeed_credits: {
      keywords: ["indeed", "credits", "sponsored job", "sponsor"],
      label: "Credits for Indeed",
      blurb: "Request Indeed credits or ask about sponsored jobs.",
      icon: "coins",
      fields: GENERAL_FIELDS,
      title: (d) => d.subject || "Indeed credits"
    },

    quickbooks: {
      keywords: ["quickbooks", "quick books", "qb", "invoice", "invoices"],
      label: "QuickBooks",
      blurb: "Access, invoices or anything in QuickBooks.",
      icon: "ledger",
      fields: GENERAL_FIELDS,
      title: (d) => d.subject || "QuickBooks"
    },

    offboarding: {
      keywords: ["offboard", "offboarding", "leaving", "termination", "last day", "remove access"],
      label: "Offboarding",
      blurb: "Remove someone's access everywhere, the same day.",
      icon: "userminus",
      adminOnly: true,
      fields: [
        { name: "person",  label: "Who is leaving",      type: "text",     required: true,  placeholder: "Full name" },
        { name: "email",   label: "Their work email",    type: "email",    required: true,  placeholder: "name@hunterrecruitment.net" },
        { name: "lastDay", label: "Last day",            type: "date",     required: true },
        { name: "notes",   label: "Anything else",       type: "textarea", required: false, placeholder: "Shared accounts they used, devices to collect, etc." }
      ],
      // Every system where access must be removed. Admins tick each one in the request (each tick is logged).
      checklist: [
        "Microsoft 365 (email, Teams, OneDrive)", "Workable", "JazzHR", "Indeed", "LinkedIn", "Zoom Phone", "ZRA",
        "Zapier", "MailParser", "Fathom", "Udemy", "Classet / Jeanie", "QuickBooks",
        "HRA Dashboard (Firebase login, config.js, rules)", "Credential vault (Bitwarden)", "Rotate shared passwords they knew"
      ],
      title: (d) => `Offboard ${d.person || "team member"}${d.lastDay ? " (last day " + d.lastDay + ")" : ""}`
    },

    general: {
      label: "General help",
      blurb: "Ask for help with anything that isn't listed.",
      icon: "spark",
      fields: GENERAL_FIELDS,
      title: (d) => d.subject || "General help"
    }
  },

  /* 7) Client Pipeline (Workable). Data is copied from Workable by the sync in
        workable-sync/ (see WORKABLE-SETUP.md). The dashboard only displays it. */
  workable: {
    // Who manages which clients. The account manager whose email matches the
    // person signed in is highlighted in green and opened automatically.
    // Client names must match the client names the sync produces (see clientFrom).
    // TEST DATA: true shows made-up clients and candidates in the Client Pipeline and Insights,
    // so everyone can try things out. Nothing is written to Firebase. Set to false when Workable is connected.
    testData: false,

    // Client names must match Workable's job Department exactly. Clients not listed here appear under "Unassigned".
    // Starting lists from who submitted candidates for each client (Nov 2026); add or move clients as needed.
    accountManagers: [
      { name: "Jen Omohundro",  email: "jomohundro@hunterrecruitment.net",
        clients: ["A-Zone Environmental Services", "Bee Right There Heating & Air", "Caccia Home Services", "Miller EG Design", "TBM Hardwoods", "Ted's Air, Plumbing & Electric"] },
      { name: "Megan Whitmyer", email: "mwhitmyer@hunterrecruitment.net",
        clients: ["Bio Plumbing", "Busby's Heating & Air Conditioning", "Trust 1 Services", "Zenner & Ritter", "Van DerBosch", "Barker and Sons Plumbing"] },
      { name: "Katlin O'Steen", email: "kosteen@hunterrecruitment.net",
        clients: ["Prince Service", "Unified Defense"] }   // from the Prince Workable account (see workable.accounts.prince)
    ],

    // How a Workable job is matched to a client:
    //   "department"  the job's Department in Workable is the client name (default)
    //   "title"       the client name is in the job title, e.g. "Plumber - Beyond Wow Plumbing"
    clientFrom: "department",
    // Workable departments that are not clients (internal HRA hiring). Their jobs are skipped.
    ignoreDepartments: ["Hunter Recruitment Advisors"],

    // Optional extra details shown in each client's title bar, and manual overrides
    // when a client's jobs don't follow the rule above.
    clients: {
      // "Ted's Air, Plumbing & Electric": { location: "City, ST", hours: "20 hours/wk" }
    },

    // Your Workable pipeline stage names (not case sensitive). A candidate shows in
    // the table once they reach any "submitted" stage or later.
    stages: {
      // Your real Workable pipeline (confirmed by Inspect, Nov 2026), plus older names from the Power BI funnel
      // so past history is still recognized. Stages not listed (Sourced, Applied, Jeanie In Screening,
      // Candidate Hold, AI Opt Out...) don't move a candidate forward on their own.
      screen:    ["Phone Screen Completed", "Jeanie Phone Screen Completed", "Submitted to AM", "Phone Screen", "Screening"],
      submitted: ["Submitted to Hiring Manager", "Submitted to Client", "Submitted"],
      interview: ["HM Interview Requested", "Hiring Mgr Interview Scheduled", "Post Interview Follow-Up", "Assessment",
                  "Interview Scheduled", "In-Person Interview Scheduled", "Interview"],
      offer:     ["Offer Prep/Made", "Offer Accepted", "Offer", "Offer Made"],
      hired:     ["Hired"]
    },

    // Words in a disqualification reason or comment that mark a status color.
    noShowWords:      ["no show", "no-show", "ncns", "no call"],
    fellThroughWords: ["declined offer", "offer declined", "quit", "fired", "rescinded", "no show to start", "didn't start"],

    // Account managers come from Workable too: each client gets the owner of its most recent requisition
    // ("owner", or "hiringManager"). The accountManagers list above always wins, and adds emails.
    amSource: "owner",
    // Other Workable accounts read by the sync. Its token and subdomain live only in GitHub Secrets
    // (PRINCE_WORKABLE_TOKEN, PRINCE_WORKABLE_SUBDOMAIN).
    accounts: {
      prince: {
        // Split into two clients by the job's Department in Workable (words matched, not case sensitive).
        // Anything else (e.g. Trust USA, or no department) goes to Unified Defense, as Katlin asked (Dec 2026).
        departments: [
          { client: "Prince Service",  match: ["prince"] },
          { client: "Unified Defense", match: ["unified", "trust"] }
        ],
        defaultClient: "Unified Defense",
        // Prince's own pipeline (Katlin, Dec 2026): Sourced, Applied, Jeanie In Screening, Jeanie Phone Screen Completed,
        // Jeanie No Response/Opt Out, Check Rehire Eligibility, Initial Contact Made, Phone Screen Scheduled, Submitted to AM,
        // Submitted to Hiring Manager, Hiring Manager Interview, Interview Follow-up, Candidate on Hold, Assessment, Offer, Hired.
        // Names are compared ignoring case, spaces and dashes. The sync log lists any stage it doesn't recognize.
        stages: {
          screen:    ["Jeanie Phone Screen Completed", "Phone Screen Completed", "Submitted to AM"],
          submitted: ["Submitted to Hiring Manager", "Submitted to Client", "Submitted",
                      "Candidate on Hold"],   // comes after the interview steps in Prince's pipeline
          interview: ["Hiring Manager Interview", "Project Manager Interview", "Interview Follow-up", "Post Interview Follow-Up",
                      "Assessment", "HM Interview Requested", "Hiring Mgr Interview Scheduled", "Interview Scheduled", "Interview"],
          offer:     ["Offer", "Offer Made", "Offer Accepted", "Offer Prep/Made"],
          hired:     ["Hired"]
        },
        stageDates: {
          submittedToAM:      ["Submitted to AM"],
          interviewRequested: ["HM Interview Requested"],
          interviewScheduled: ["Hiring Manager Interview", "Project Manager Interview", "Interview Scheduled"],
          offerPrep:          ["Offer", "Offer Made"],
          offerAccepted:      ["Offer Accepted"]
        },
        ignoreStages: ["Jeanie No Response", "Jeanie No Response/Opt Out", "Check Rehire Eligibility", "Initial Contact Made", "Phone Screen Scheduled"],
        // Change this date to make the next Prince run re-read everything once (new stages, the split). It resumes by itself.
        reloadVersion: "2026-12-07",
        // Prince's API allowance is small (10 requests / 10 s) and mostly used by other tools: go slower (1 request
        // every 10 s) and, when Workable says "slow down", pause 1 minute and continue (up to 10 times per run).
        paceMs: 10000, slowDownPauses: 10
      }
    },
    // Workable Open Jobs report, tab 1 ("Hiring Plan", same as the weekly Workable export): which requisition statuses to list.
    // Workable statuses: open, filled, cancelled, on_hold, reserved, approved, pending, draft, rejected, processing. Tab 2 always lists only "open".
    openJobsStates: ["open", "filled", "cancelled"],
    openJobsHideJobStates: ["closed", "archived"],   // like the export: leave out requisitions whose job is closed or archived in Workable
    // Workable Open Jobs report: row colors (how candidates are handled in Jazz). Client names = Workable department.
    // Clients not listed have no color. Prefilled from the Nov 2026 report; edit anytime.
    openJobsColors: {
      noAction:       ["AMBAC International", "Barker and Sons Plumbing", "Copeland Home Services", "Evan Butchen CPA", "Hearn Plumbing, Heating & Air",
                       "Hunter Recruitment Advisors", "Master Electric Inc.", "Phoenix Products", "Plumbing Solutions, Inc", "Progressive AC", "Van DerBosch"],
      highPriority:   ["S and J Plumbing"],
      secondPriority: ["Arnold & Sons Plumbing, Sewer & Drain", "Delaware County Supply", "Gilmer", "Gilmer - Dayton", "Integrity Heating & Cooling",
                       "Lloyd Home Service", "Redwood City Alarms", "Taylor Gas"],
      moveAll:        []
    },
    // Exact stages behind the Client Pipeline date columns (first time a candidate entered one of them)
    stageDates: {
      submittedToAM:      ["Submitted to AM"],
      interviewRequested: ["HM Interview Requested"],
      interviewScheduled: ["Hiring Mgr Interview Scheduled", "Interview Scheduled", "In-Person Interview Scheduled"],
      offerPrep:          ["Offer Prep/Made", "Offer Made", "Offer"],
      offerAccepted:      ["Offer Accepted"]
    },
    // Start dates from Workable offers cost one request per hire; HRA records almost no offers in Workable, so this is off.
    startDatesFromOffers: false,
    lookbackDays: 365,                  // ignore candidates older than this
    syncEveryMinutes: 30,               // shown on the page; the schedule itself is in the workflow file
    sourcingWeeks: 8                    // weeks of sourcing numbers kept (the page lets people pick how many to show)
  },

  /* 8) Links in the left panel. */

  links: {
    sharepoint: "https://hunterrecruitmentnet.sharepoint.com/sites/TeamSite"
  },

  // Meeting assistant (Zoom + free AI). Paste the Cloudflare helper link here after setup
  // (see zoom-helper/SETUP.md), e.g. "https://hra-meetings.yourname.workers.dev".
  // Who can use it is set in Super admin → Tools → Meeting assistant (Only me by default).
  meetingAssistant: {
    enabled: false,   // false = hidden from everyone, including super admins (paused). true = shown per Super admin → Tools.
    helperUrl: ""
  },

  /* 9) "Who to contact" directory. Each person lists what they help with and how to reach them.
        how: list of contact options, any of:
          { type: "request" }                          opens a General help request in the Request Center
          { type: "link", label, url }                 opens a website (e.g. a ticket portal)
          { type: "phone", value }                     Zoom Phone number (call + copy)
          { type: "email", value }                     email address (email + copy)
        keywords: extra words people might search for. example: true marks placeholder details. */
  contacts: {
    people: [
      { name: "Juan Rochin", role: "Systems", color: "navy",
        summary: "Systems, how things work, connections between tools, and our systems overall.",
        handles: ["Systems", "Functionality", "Connections", "Dashboard and tools"],
        keywords: ["system", "systems", "dashboard", "workable", "zoom", "integration", "connection", "automation", "not working", "feature", "tool", "sharepoint", "request center", "pipeline"],
        how: [{ type: "request", label: "Send a request", detail: "Opens a General help request. Juan gets it right away." }] },

      { name: "Vector Choice", role: "IT support partner", color: "teal",
        summary: "Everything IT: account problems, passwords, laptops and equipment.",
        handles: ["All IT", "Accounts and passwords", "Laptops and equipment"],
        keywords: ["it", "laptop", "computer", "password", "locked out", "login", "account", "equipment", "printer", "headset", "monitor", "outlook", "email", "teams", "mfa", "vpn", "wifi", "internet", "software"],
        how: [{ type: "link", label: "Open an IT ticket", url: "https://support.vectorchoice.com/app", detail: "Vector Choice's support portal" }] },

      { name: "Kristin Cooney", role: "Company questions", color: "orange", example: true,
        summary: "All questions about the company.",
        handles: ["Company questions", "Policies", "General"],
        keywords: ["company", "policy", "policies", "holiday", "office", "question", "general"],
        how: [{ type: "phone", value: "(480) 555-0142" }, { type: "email", value: "kcooney@hunterrecruitment.net" }] },

      { name: "Jane Doe", role: "Human resources", color: "purple", example: true,
        summary: "HR questions.",
        handles: ["HR", "Time off", "Benefits"],
        keywords: ["hr", "human resources", "benefits", "pto", "time off", "vacation", "sick", "leave", "onboarding", "handbook"],
        how: [{ type: "phone", value: "(480) 555-0167" }, { type: "email", value: "jane.doe@hunterrecruitment.net" }] },

      { name: "Selina Kyle", role: "Accounts and payroll", color: "green", example: true,
        summary: "Questions about your account or payroll.",
        handles: ["Payroll", "Paychecks", "Account questions"],
        keywords: ["payroll", "pay", "paycheck", "salary", "w2", "w-2", "tax", "direct deposit", "invoice", "account", "billing", "commission"],
        how: [{ type: "phone", value: "(480) 555-0189" }, { type: "email", value: "selina.kyle@hunterrecruitment.net" }] }
    ],
    accountManager: {
      title: "Your account manager",
      summary: "Anything about your process, your work, or the details of your job.",
      keywords: ["process", "job", "work", "client", "candidate", "schedule", "task", "how do i", "role", "duties", "account manager"]
    },
    footer: "Still unsure? Contact your account manager."
  },

  /* 10) Helper chat (bubble in the bottom-right corner). It answers from the dashboard itself:
         who to contact (contacts above), which request form to use (requestTypes, using their
         "keywords"), and questions about the Client Pipeline data. */
  helper: {
    name: "HRA Helper",
    greeting: "Hi! Tell me what's going on and I'll point you to the right person or request. You can also ask me about the client pipeline, like “How many clients does Jen Omohundro have?”"
  }
};
