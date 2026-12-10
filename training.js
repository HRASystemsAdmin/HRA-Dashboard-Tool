/* ==========================================================================
   HRA Training — courses
   --------------------------------------------------------------------------
   HOW TO CHANGE THINGS LATER
   • Hide a course:      add  hidden: true  to it (it disappears for everyone, progress is kept).
   • "Coming soon":      add  soon: true  (shows the card, locked).
   • Remove a course:    delete its block below (and any "course:" links pointing to it).
   • Edit a video/link:  most links live in the shared parts at the top (SHARED), so one
                         change updates every course that uses it.
   Step types:
     content    a short card (title, text, bullets, callout, visual)
     action     something to do; the person ticks "I've done this" to continue (optional links)
     quiz       a question with options; must pick the right one to continue
     values     tap every card to reveal it (key = the big letter/word on the front)
     steps      a short walkthrough revealed one step at a time
     resources  a list of videos/documents; tap each one (optional: true lets people continue anyway)
     complete   the finish line
   Screenshots:  image: { src, alt }  or  images: [ ... ]  on a content/action step (tap to enlarge).
   Who sees a course: admins choose in Training → "Assign courses". Until then a course is
                      only for assigned people, unless it has  assign: "everyone"  below.
   Setup guides:      kind: "guide"  (category "setup"). Guides are not courses: they're for
                      everyone, always, and show in the Account setup section.
                      Guides have no quick checks (quiz steps are skipped in guides).
                      pdf: "assets/..."  makes the download button "Download as PDF" with that file.
   Drafts:            draft: "newhire"  keeps a course visible only to the Super J admin until it's set to Show
                      in Super admin → Super J admin → "New hire training".
   Links: { label, key } uses links below · { label, url } a direct address · { label, course } opens another course.
   ========================================================================== */

(() => {
  const SP = "https://hunterrecruitmentnet.sharepoint.com";
  const L = {
    teamSite: SP + "/sites/TeamSite",
    awards: SP + "/sites/TeamSite/SitePages/BEyond%20The%20Stars.aspx",
    idealBook: SP + "/:b:/r/sites/HRATraining/Shared%20Documents/Training%20Guides/The%20Ideal%20Team%20Player%20-%20Patrick%20M_.pdf?d=wfa3c0338374e45b3af49e05c1de109f3&csf=1&web=1&e=dEqs0F",
    idealReview: SP + "/:b:/r/sites/HRATraining/Shared%20Documents/Training%20Guides/The%20Ideal%20Team%20Player%20Review.pdf?d=w17caaea7443c4c28a2ccb6ca0066abc4&csf=1&web=1&e=Xipiuo",
    remoteDesktop: SP + "/:b:/r/sites/HRATraining/Shared%20Documents/Misc/Remote%20Desktop%20Access%2010.25.pdf?csf=1&web=1&e=0bhYwV",
    linkedinCover: SP + "/:i:/r/sites/HRAMarketing/MarketingResources/15%20LinkedIn%20Personal%20Cover%201584%20x%20396px.png?d=wa0eca30379384c4780d1f990ea7e0ec2&csf=1&web=1&e=mayanD",
    zoomInstructions: SP + "/:b:/r/sites/HRATraining/Shared%20Documents/Training%20Guides/Zoom%20Instructions.pdf?csf=1&web=1&e=LUZdJi",
    zoomLoom: "https://www.loom.com/share/d173ca94d4b44a86a34b9fb05be05f94",
    zoomDownload: "https://zoom.us/download",
    cultureVideo: "https://www.youtube.com/watch?v=mJn9BzH9iHY",
    workableAcademy: "https://www.workableacademy.com/courses",
    workableStart: "https://help.workable.com/hc/en-us/articles/14190351306263-Getting-Started-with-Workable-Academy",
    calendly: "https://calendly.com/",
    calendlyVideo: "https://youtu.be/BEVPZxDZAJk",
    clientFolders: SP + "/sites/TeamSite/Client%20Folders/Forms/AllItems.aspx"
  };

  /* ---------------- SHARED PARTS (reused by the training guides) ---------------- */
  const culture = (variant) => ({ id: "culture", title: "Our culture", steps: [
    { id: "welcome", type: "content", visual: "hello:navy", title: "Welcome to your training!",
      text: "We are so excited to have you on our team! This guide walks you through our culture, your tools, the basics of the job and how we work. One step at a time." },
    variant === "awards"
      ? { id: "defining-culture", type: "action", title: "Defining our culture",
          text: "Our culture shows in how we recognize each other. Visit our awards page to see the people and moments we celebrate.",
          link: { label: "Visit the awards page", url: L.awards }, confirm: "I visited the awards page" }
      : { id: "defining-culture", type: "action", title: "Defining our culture",
          text: "Start with this short video about who we are: our values, our mission and our legacy.",
          link: { label: "Watch: Our Values, Our Mission, Our Legacy", url: L.cultureVideo }, confirm: "I watched the video" },
    { id: "ideal-team-player", type: "resources", title: "The Ideal Team Player",
      text: "We use Patrick Lencioni's book The Ideal Team Player to describe the kind of teammate we all aim to be. Open both documents.",
      items: [
        { title: "The Ideal Team Player by Patrick Lencioni", note: "The book (PDF)", url: L.idealBook },
        { title: "The Ideal Team Player Review", note: "A short review of the key ideas (PDF)", url: L.idealReview }
      ] },
    { id: "ideal-quiz", type: "quiz", title: "Quick check",
      question: "According to The Ideal Team Player, what three virtues make a great teammate?",
      options: ["Fast, friendly and focused", "Humble, hungry and smart", "Loyal, organized and creative"], answer: 1,
      explain: "Humble, hungry and (people) smart. Keep these in mind; they come up a lot at HRA." }
  ] });

  const tools = (variant) => ({ id: "tools", title: "Your tools", steps: [
    { id: "remote-desktop", type: "action", title: "Remote Desktop for LinkedIn",
      text: "We access LinkedIn through Remote Desktop. Follow the guide to set it up.",
      link: { label: "Open the Remote Desktop guide", url: L.remoteDesktop }, confirm: "Remote Desktop is set up" },
    { id: "authenticator", type: "action", title: "Microsoft Authenticator",
      text: "Check your email for the Microsoft Authenticator set-up. It keeps your HRA account secure when you sign in.",
      callout: { tone: "info", text: "Look in your inbox (and spam) for the Microsoft Authenticator email." },
      confirm: "Microsoft Authenticator is set up" },
    { id: "linkedin-cover", type: "action", title: "Your LinkedIn cover photo",
      text: "Download the HRA LinkedIn cover image and set it as the cover photo on your LinkedIn profile.",
      link: { label: "Get the LinkedIn cover photo", url: L.linkedinCover }, confirm: "My LinkedIn cover photo is updated" },
    variant === "sourcer"
      ? { id: "zoom", type: "action", visual: "zoom-app", title: "The Zoom phone platform",
          text: "Zoom is how we call and meet. Download the Zoom Workplace app if you don't have it yet.",
          link: { label: "Zoom Workplace app", url: L.zoomDownload }, confirm: "Zoom Workplace is installed" }
      : { id: "zoom", type: "resources", visual: "zoom-app", title: "The Zoom phone platform",
          text: "Get to know the Zoom Workplace app, then download it if you don't have it yet.",
          items: [
            { title: "Zoom Workplace training", note: variant === "contractor" ? "Short video overview" : "Zoom instructions (PDF)", url: variant === "contractor" ? L.zoomLoom : L.zoomInstructions },
            { title: "Zoom Workplace app", note: "Download center", url: L.zoomDownload }
          ] }
  ] });

  const jobBasics = () => ({ id: "job-basics", title: "Job basics", steps: [
    { id: "what-is-recruiter", type: "resources", title: "What is a recruiter?",
      text: "Two short videos to set the stage: the recruiter's role, and how agencies fit into recruitment.",
      items: [
        { q: "What is a recruiter?", title: "My job in Recruitment - Career Advice & Tips", url: "https://youtu.be/ZOW2U9bIeh0" },
        { q: "How are agencies part of recruitment?", title: "What is Recruitment and Selection?", url: "https://youtu.be/yeVmteq8D_Q" }
      ] },
    { id: "recruitment-process", type: "resources", title: "The recruitment process",
      text: "The building blocks of recruiting.",
      items: [
        { q: "Define the pieces of the recruitment process", title: "HR Basics: Recruitment", url: "https://youtu.be/CNU2ZMOnf1I", minutes: "7.11" },
        { q: "Internal vs. external hiring: pluses and minuses", title: "INTERNAL vs EXTERNAL Recruiting", url: "https://youtu.be/zoNPGuQiBU0", minutes: "3.56" },
        { q: "What is a job description?", title: "HR Basics: Job Descriptions", url: "https://youtu.be/5ml7NX81ijg", minutes: "7.51" }
      ] },
    { id: "postings-ats", type: "resources", title: "Job postings and applicant tracking",
      items: [
        { q: "What is a job posting?", title: "How to Write a Job Description - How to Recruit a Good Job Candidate", url: "https://youtu.be/uIjoSsof-qg", minutes: "6.58" },
        { q: "Job posting vs. description", title: "Job Description vs. Job Posting – What's the Difference?", url: "https://youtu.be/NaA1hfbxe6M", minutes: "1.38" },
        { q: "What is applicant tracking?", title: "Applicant Tracking System and Recruitment", url: "https://youtu.be/vgABDe06OMI", minutes: "3.04" }
      ] },
    { id: "posting-quiz", type: "quiz", title: "Quick check",
      question: "What's the main difference between a job description and a job posting?",
      options: ["They're the same thing", "The description outlines the role's duties; the posting is the ad that attracts candidates", "The posting is only for internal candidates"], answer: 1,
      explain: "The job description defines the role. The job posting is the advertisement written to attract the right candidates." },
    { id: "sourcing", type: "resources", title: "Sourcing vs. recruitment",
      text: "One video covers it all (about 20 minutes). Watch for the answers to these questions:",
      bullets: ["What is recruitment sourcing?", "Are candidates hard to convince?", "What positions are good for sourcing?", "When does sourcing look like recruitment?", "How long does sourcing take?", "Managing sourcing campaigns, and beginner advice"],
      items: [{ title: "Sourcing versus traditional recruitment? Tips and timing.", url: "https://youtu.be/XH37Dpi9ia0", minutes: "20.06" }] },
    { id: "calendly", type: "action", title: "Set up your scheduling link",
      text: "Create a free Calendly account so candidates can book time with you. You can also use Microsoft Bookings or Zoom Scheduler.",
      links: [{ label: "Calendly", url: L.calendly }, { label: "Video: setting up Calendly", url: L.calendlyVideo }],
      confirm: "My scheduling link is set up" },
    { id: "boolean", type: "resources", title: "Keyword and Boolean searches",
      text: "Searching is a core skill. These three short videos explain how.",
      items: [
        { q: "What are keyword searches?", title: "How to Choose Keywords", url: "https://youtu.be/BoujP8KoK7E", minutes: "2.42" },
        { q: "What is Boolean searching?", title: "Boolean Operators (AND OR NOT)", url: "https://youtu.be/bCAULDuMcso", minutes: "3.43" },
        { q: "What are Boolean modifiers?", title: "Boolean Modifiers \"\", *, ( )", url: "https://youtu.be/Ed7EswsnEbM", minutes: "3.34" }
      ] },
    { id: "boolean-quiz", type: "quiz", title: "Quick check",
      question: "You want candidates whose profiles mention both “HVAC” and “service”. Which search finds that?",
      options: ["HVAC OR service", "HVAC AND service", "HVAC NOT service"], answer: 1,
      explain: "AND narrows the search to results with both words. OR widens it, and NOT excludes a word." },
    { id: "boolean-quiz-2", type: "quiz", title: "Quick check",
      question: "What do quotation marks do, as in “service technician”?",
      options: ["Search for that exact phrase", "Search for either word", "Exclude the phrase"], answer: 0,
      explain: "Quotes keep the words together, so you only get that exact phrase." }
  ] });

  const templates = (items) => ({ id: "templates", type: "content", title: "Our templates",
    text: "We use templates for communication with candidates, account managers and clients. Your trainer will introduce each one:",
    chips: items });

  const candidateMgmt = () => [
    { id: "candidates", type: "steps", title: "Candidate management",
      text: "How a candidate moves through our process. Tap “Next step” as you go.",
      items: [
        { title: "Load the candidate into Workable", text: "Download the resume and change the candidate's status." },
        { title: "Set up the phone screen", text: "In the Interview tab: send the interview invite and add the interview guide (and learn where to find or create guides)." },
        { title: "Run the phone screen", text: "Introduce yourself, find the candidate's pain point with empathy, and use the STAR method." },
        { title: "After the phone screen", text: "Update the status, submit the candidate, confirm the next interview with the client, and contact them every 48 hours." }
      ],
      callout: { tone: "info", text: "Always update discussions and status changes in Workable. Your trainer will email you a practice resume and walk you through it while you share your screen." } },
    { id: "star-quiz", type: "quiz", title: "Quick check",
      question: "In a phone screen, what does the STAR method stand for?",
      options: ["Skills, Training, Attitude, Results", "Situation, Task, Action, Result", "Start, Talk, Ask, Respond"], answer: 1,
      explain: "Situation, Task, Action, Result. It helps candidates give clear, specific examples." },
    { id: "follow-up-quiz", type: "quiz", title: "Quick check",
      question: "After submitting a candidate, how often should you contact them?",
      options: ["Every 48 hours", "Once a week", "Only when the client replies"], answer: 0,
      explain: "Stay in touch every 48 hours, and log every update in Workable." }
  ];

  const homeServicesIntro = () => ({ id: "home-services-intro", type: "content", visual: "trades", title: "Home Services",
    text: "Most of our clients are in home services. You'll learn the typical roles, responsibilities, pay scales and commission, and why home services is unique.",
    link: { label: "Take the Home Services Highlights course", course: "home-services" } });

  const responsibility = (items) => ({ id: "responsibility", type: "content", title: "A day in the life of a recruiter",
    text: "What does the job look like at HRA, and what's expected of you? Your trainer will go over:",
    chips: items });

  const firstAssignment = (withRolePlay) => ({ id: "first-assignment", type: "action", title: withRolePlay ? "Your first assignment" : "Your first sourcing assignment",
    text: "Time to put it into practice. You'll get your first sourcing assignment in a meeting with the team.",
    bullets: withRolePlay ? ["Introduction to your first sourcing assignment, in a meeting with the team", "Role-play a phone screen, or have a team member listen in on one"] : undefined,
    confirm: "I've met with the team about my first assignment" });

  const done = (txt) => ({ id: "done", type: "complete", title: "Training guide complete!", text: txt || "You've finished this training guide. Great work, and welcome to the team!" });

  /* ---------------- COURSES ---------------- */
  window.HRA_TRAINING = {
    // Who can see everyone's progress and answer questions (admins always can).
    // Add managers here AND in firestore.rules → trainerEmails().
    trainers: [],

    // Links used by the Onboarding course. Paste the real "Copy link" URLs from SharePoint when you have them.
    links: {
      teamSite: L.teamSite,
      emailInstructions: "",
      signatureLogo: "",
      ourTeam: "",
      communityLogins: "",
      zoomDownload: L.zoomDownload,
      zoomBackground: "",
      workable: "",
      microsoftTraining: "",
      quickbooks: ""
    },

    categories: [
      { id: "paths", label: "New hire paths", sub: "One path for contractors and one for full-time employees, then a track for each role." },
      { id: "onboarding", label: "Onboarding" },
      { id: "setup", label: "Account setup", sub: "Step-by-step guides to set up your accounts and apps. Available to everyone." },
      { id: "guides", label: "Training guides" },
      { id: "tools", label: "Tools and systems" },
      { id: "industry", label: "Industry knowledge" },
      { id: "communication", label: "Communication" },
      { id: "library", label: "Library" }
    ],
    // More courses (Training guides, Time Reporting, JazzHR, Home Services) are saved in
    // training-archive.js. Copy a course block from there into the list below to bring it back.

    courses: [
      {
        id: "onboarding-contractor", category: "onboarding", icon: "rocket", color: "orange", assign: "everyone",
        title: "Onboarding - Contractor", minutes: 20,
        summary: "Your first steps at HRA: our values, the Team Site, email, Zoom, Workable and where to get help.",
        modules: [
          { id: "welcome", title: "Welcome", steps: [
            { id: "hello", type: "content", visual: "hello",
              title: "Welcome to HRA!",
              text: "We are so excited to have you on our team! This short course walks you through everything you need to get set up. Take it one step at a time. Your progress saves automatically." },
            { id: "kindd", type: "values",
              title: "At HRA, we Be KINDD",
              text: "These five values guide how we work with each other and our clients. Tap each one to reveal it.",
              items: [
                { key: "K", name: "Keep Learning", text: "We must constantly be learning newer insights of our craft and the industries we are working in to better serve our business partners.", icon: "search" },
                { key: "I", name: "Improving Lives", text: "Ask yourself, “how can I be of service to my teammates and business partners?” and then do it.", icon: "hands" },
                { key: "N", name: "Numbers Matter", text: "We are a fact-based provider of talent management consultation.", icon: "chart" },
                { key: "D", name: "Deliver Excellence", text: "Provide an enterprise-level of service that creates positive fanaticism of HRA's team and services.", icon: "award" },
                { key: "D", name: "Dedication", text: "It's hard to beat a person who never gives up!", icon: "flag" }
              ] },
            { id: "kindd-quiz", type: "quiz",
              title: "Quick check",
              question: "What does the last “D” in KINDD stand for?",
              options: ["Discipline", "Dedication", "Diversity", "Delivery"], answer: 1,
              explain: "Dedication: it's hard to beat a person who never gives up!" },
            { id: "zywave", type: "content", visual: "lms-email",
              title: "Zywave is our Learning Management System",
              text: "You'll receive emails directly from Zywave University to register and log in to your personalized training modules.",
              bullets: ["The email comes from notifications@learning.zywave.com", "Look for it later today and complete the modules assigned to you"],
              callout: { tone: "warn", text: "Log in with your username. Do not use “Continue with Microsoft” or “Continue with Google”." } },
            { id: "zywave-quiz", type: "quiz",
              title: "Quick check",
              question: "How should you sign in to Zywave?",
              options: ["Continue with Microsoft", "With my Zywave username", "Continue with Google"], answer: 1,
              explain: "Always use your Zywave username. The Microsoft and Google buttons won't connect you to your HRA modules." },
            { id: "ahead", type: "content", visual: "roadmap",
              title: "What's ahead",
              text: "Your training is separate from your onboarding. Here's what this onboarding covers:",
              chips: ["Team Site", "Email signature", "Contact list", "Shared resources", "Zoom Phone", "Zoom background", "Workable", "IT help", "Microsoft resources"] }
          ] },

          { id: "team-site", title: "Team Site", steps: [
            { id: "site", type: "action", visual: "teamsite",
              title: "The HRA Team Site",
              text: "Our team site is where you'll find useful information. It houses most of our internal resources, and many steps in this course point you there.",
              link: { label: "Open the HRA Team Site", key: "teamSite" },
              confirm: "I opened the Team Site" },
            { id: "signature", type: "action", visual: "signature",
              title: "Set up your email signature",
              text: "Set up your signature in your email account. The instructions and logo are on the Team Site. Your finished signature should look like the example.",
              callout: { tone: "info", text: "Your email address and the website must be hyperlinks." },
              links: [{ label: "Email instructions", key: "emailInstructions" }, { label: "Get the logo", key: "signatureLogo" }],
              confirm: "My signature is set up" },
            { id: "our-team", type: "action", visual: "teamsite:Our Team",
              title: "Meet your coworkers",
              text: "The employee contact list is on the Team Site under “Our Team”. Always use the Team Site, as it has the most current information.",
              link: { label: "Open Our Team", key: "ourTeam" },
              confirm: "I found the Our Team list" },
            { id: "community", type: "action", visual: "teamsite:Community Passwords",
              title: "Community shared resources",
              text: "We share certain login credentials as a group for platforms like LinkedIn, Indeed and ZipRecruiter. You'll find them under “Community Passwords” on the Team Site. More details come during your training.",
              callout: { tone: "warn", text: "Shared logins are for HRA work only. Never share them outside the team." },
              link: { label: "Open Community Login Information", key: "communityLogins" },
              confirm: "I can open Community Passwords" },
            { id: "site-quiz", type: "quiz",
              title: "Quick check",
              question: "Where's the best place to find a coworker's current contact information?",
              options: ["My email inbox", "Zoom contacts", "Team Site → Our Team", "Workable"], answer: 2,
              explain: "The Team Site's Our Team list is always the most current." }
          ] },

          { id: "zoom", title: "Zoom", steps: [
            { id: "zoom-phone", type: "action", visual: "zoom-app",
              title: "The Zoom Phone platform",
              text: "We use Zoom Phone at HRA for internal and external calls. Make sure the app is installed and you can sign in.",
              callout: { tone: "info", text: "It may already be on your computer. Check before downloading." },
              link: { label: "Zoom download center", key: "zoomDownload" },
              confirm: "Zoom is installed and I can sign in" },
            { id: "zoom-bg-get", type: "action", visual: "zoom-bg",
              title: "Get the HRA virtual background",
              text: "We use a virtual background for our Zoom calls. If you don't already see it in Zoom under Backgrounds & effects, download it here.",
              link: { label: "Download the Zoom background", key: "zoomBackground" },
              confirm: "I have the background image" },
            { id: "zoom-bg-set", type: "steps",
              title: "Set it as your background",
              text: "Follow these steps in the Zoom app. Tap “Next step” as you go.",
              items: [
                { title: "Open your profile", text: "Click your profile picture in the top-right corner." },
                { title: "Go to Settings", text: "Choose Settings from the dropdown menu." },
                { title: "Backgrounds & effects", text: "In the left menu, select Background & Effects." },
                { title: "Add the image", text: "Click the + button, choose Add Image, and select the HRA background." },
                { title: "Select it", text: "Click the HRA background so it's used in your meetings." }
              ],
              callout: { tone: "info", text: "The logo looks reversed on your own screen, but others see it correctly." } },
            { id: "zoom-quiz", type: "quiz",
              title: "Quick check",
              question: "You're joining a meeting on behalf of one of our clients. What should you do?",
              options: ["Keep the HRA background", "Change your background", "Turn your camera off"], answer: 1,
              explain: "When you represent a client, change your background so it fits that client." }
          ] },

          { id: "systems", title: "Systems and help", steps: [
            { id: "workable", type: "action", visual: "recruiting",
              title: "Our Applicant Tracking System",
              text: "The ATS we use is Workable. Recruiters receive an email for access and are asked to verify their email address. You can always reach it through the Team Site's Recruiting page.",
              link: { label: "Open Workable", key: "workable" },
              confirm: "I verified my Workable email" },
            { id: "it-help", type: "content", visual: "it-flow",
              title: "Having IT issues?",
              text: "Someone will reach out as quickly as possible. Just follow this order:",
              bullets: ["First, troubleshoot with your manager or Mindy", "Still stuck? Email it@hunterrecruitment.net"] },
            { id: "it-quiz", type: "quiz",
              title: "Quick check",
              question: "Outlook won't sync your email. What's your first step?",
              options: ["Email IT right away", "Troubleshoot with your manager or Mindy", "Reinstall Outlook", "Wait until tomorrow"], answer: 1,
              explain: "Always troubleshoot with your manager or Mindy before sending an IT request." }
          ] },

          { id: "wrap-up", title: "Wrap-up", steps: [
            { id: "microsoft", type: "action", visual: "teamsite:Training",
              title: "Microsoft resources",
              text: "Go through the Microsoft Resources on the Team Site to complete your account set-up. You'll find the link at the bottom of the Training page: Microsoft Training Resources.",
              link: { label: "Microsoft Training Resources", key: "microsoftTraining" },
              confirm: "I went through the Microsoft resources" },
            { id: "explore", type: "content", visual: "explore",
              title: "Explore the Team Site",
              text: "Take time to look around the Team Site. There's A LOT of useful information and resources there.",
              bullets: ["The site is a work in progress and keeps growing", "It's built to help you, so feedback is always welcome!"],
              link: { label: "Open the HRA Team Site", key: "teamSite" } },
            { id: "done", type: "complete",
              title: "You're all set!",
              text: "You've finished your contractor onboarding. Welcome to the team. We're glad you're here!" }
          ] }
        ]
      },
      /* ---------------- ACCOUNT SETUP GUIDES (not courses: everyone can open them) ---------------- */
      /* ---------- NEW HIRE PATHS (draft: only the Super J admin sees these until "New hire training" is set to Show) ---------- */
      {
        id: "newhire-contractor", category: "paths", draft: "newhire", icon: "rocket", color: "orange",
        title: "New Hire Training · Contractor", minutes: 60,
        summary: "The contractor path from the New Hire Training Guide: culture, tools, compliance, the recruiting basics and how we work.",
        pdf: "assets/training/newhire/New_Hire_Training_Guide_Contractor.pdf",
        modules: [
          culture("awards"),
          tools("contractor"),
          { id: "learning", title: "Learning", steps: [
            { id: "workable-academy", type: "resources", visual: "recruiting", title: "Workable is our ATS",
              text: "Workable Academy is an online course that walks you through the system. Sign up, then start with the courses.",
              items: [
                { title: "Workable Academy: courses", note: "Online courses", url: L.workableAcademy },
                { title: "Getting started with Workable Academy", note: "How to sign up", url: L.workableStart }
              ] },
            { id: "udemy", type: "content", title: "Udemy training",
              text: "Your Udemy courses, in this order. Start on Day 2 and keep going through the week.",
              bullets: [
                "Compliance · Cyber Security Awareness Training (1 h 27 min)",
                "Compliance · Preventing Workplace Harassment 101 (19 min)",
                "Compliance · Overcome Unconscious Bias in Hiring (1 h 22 min)",
                "Working well as a team · Working Remotely: How to Succeed in the New Workplace (2 h 6 min)",
                "Working well as a team · Feedback is Fuel (32 min)",
                "Working well as a team · Goal Crushing: Use OKRs to Achieve Business Results (32 min)",
                "Working well as a team · Write Magnetic Emails (1 h 32 min)",
                "AI Literacy at Work: Essential Skills for Every Employee (54 min)"
              ],
              callout: { tone: "info", text: "Compliance courses come first. Let your manager know when each one is done." } }
          ] },
          jobBasics(),
          { id: "work", title: "Work", steps: [
            firstAssignment(true),
            templates(["Interview", "Job posting", "Submissions", "Communications"]),
            ...candidateMgmt(),
            { id: "home-services", type: "content", visual: "trades", title: "Home Services",
              text: "Most of our clients are in home services. Your trainer will walk you through:",
              chips: ["Typical roles", "Responsibilities", "Pay scales", "Commission", "Why home services is unique"] },
            responsibility(["Candidate submission templates", "Weekly Account Manager updates", "Account Manager expectations", "Time blocking"]),
            done("You've finished the contractor training guide. Keep the First 5 Days checklist handy, and welcome to the team!")
          ] }
        ]
      },
      {
        id: "newhire-5days-contractor", category: "paths", draft: "newhire", icon: "check", color: "navy",
        title: "First 5 Days · Contractor checklist", minutes: 10,
        summary: "Day by day: what to set up, learn and practice in your first week. Items marked Full Recruiter don't apply if you're sourcing-only.",
        pdf: "assets/training/newhire/HRA_Contractor_New_Hire_Checklist_5_Days.pdf",
        modules: [
          { id: "before", title: "Before Day 1", steps: [
            { id: "how", type: "content", visual: "roadmap", title: "Your first 5 days",
              text: "Each day has its own checklist. Tick a day when everything on it is done, and meet briefly with your manager or Director each day for feedback.",
              callout: { tone: "info", text: "Items marked “Full Recruiter” don't apply if you're sourcing-only." } },
            { id: "manager-prep", type: "content", title: "Before Day 1: your manager prepares",
              text: "Your manager sets these up before you start, so everything works on Day 1:",
              bullets: ["Your email, then access to Workable, JazzHR, Zoom, Udemy, Classet (Jeanie) and Indeed", "QuickBooks Time and contractor invoicing access", "Daily 15-minute feedback check-ins for Days 1–5"] }
          ] },
          { id: "day1", title: "Day 1", steps: [
            { id: "d1", type: "action", title: "Day 1: company, systems and tool setup",
              bullets: ["Review “Our Values, Our Mission, Our Legacy”", "Review “The Ideal Team Player” by Patrick Lencioni (book review within 1 month)", "Walk through the HRA Team Site; review the employee contact list", "Confirm access to Community Shared Resources", "Set up your HRA email signature", "Download and test the Zoom Workplace app; set your Zoom virtual background", "Set up Microsoft Authenticator", "Confirm Remote Desktop access for LinkedIn; set your cover photo", "Set up Workable (ATS) access and verify your email", "Confirm access to Classet and review Jeanie", "Know the IT escalation path: manager or Director first, then it@hunterrecruitment.net"],
              callout: { tone: "info", text: "Day One goal: every tool set up, working, and with the right access." },
              confirm: "Everything on Day 1 is done" }
          ] },
          { id: "day2", title: "Day 2", steps: [
            { id: "d2", type: "action", title: "Day 2: compliance and recruiting fundamentals",
              bullets: ["Review company recruiting policies", "Start Udemy training", "Job description vs. job posting; what is applicant tracking?", "Recruiter daily workflow and time blocking", "Set up contractor invoicing (due Mondays by 10:30 am ET) and QuickBooks time entry, if needed", "Set up a free Calendly account"],
              links: [{ label: "Calendly", url: L.calendly }, { label: "Video: setting up Calendly", url: L.calendlyVideo }],
              confirm: "Everything on Day 2 is done" }
          ] },
          { id: "day3", title: "Day 3", steps: [
            { id: "d3", type: "action", title: "Day 3: candidate sourcing and phone screens",
              bullets: ["Continue Udemy training", "Kick off your first sourcing assignment", "Load a candidate into Workable (Full Recruiter)", "Phone screen setup and sending interview invites (Full Recruiter)", "Phone screen process: intro, finding the pain point, STAR method (Full Recruiter)", "After the phone screen: update status, submit, confirm the next interview, 48-hour follow-up (Full Recruiter)"],
              confirm: "Everything on Day 3 is done" }
          ] },
          { id: "day4", title: "Day 4", steps: [
            { id: "d4", type: "action", title: "Day 4: templates, industry knowledge and shadowing",
              bullets: ["Review candidate communication, job posting and interview templates", "Review submission templates (Full Recruiter)", "Home Services industry overview: roles, pay, why it's unique", "Recruiter responsibility: weekly Account Manager updates, time blocking; confirm the update format", "Shadow a teammate's phone screen (Full Recruiter)", "Continue your first sourcing assignment"],
              confirm: "Everything on Day 4 is done" }
          ] },
          { id: "day5", title: "Day 5", steps: [
            { id: "d5", type: "action", title: "Day 5: practice and check-in",
              bullets: ["Run a phone screen with a teammate listening in (Full Recruiter)", "Complete your first sourcing assignment", "End-of-Day-5 check-in with your manager"],
              confirm: "Everything on Day 5 is done" },
            { id: "able", type: "content", visual: "explore", title: "By the end of Day 5, you can…",
              bullets: ["Use HRA's systems and tools on your own", "Run keyword and Boolean searches to source candidates", "Explain the Home Services recruiting market", "Communicate with candidates and Account Managers using HRA processes and templates", "Manage candidates in the ATS end to end, including phone screens and submissions (Full Recruiter)"] },
            done("Your first week is complete. Great work, and welcome to the team!")
          ] }
        ]
      },
      { id: "newhire-fulltime", category: "paths", draft: "newhire", soon: true, icon: "rocket", color: "navy", title: "New Hire Training · Full-time", summary: "The full-time employee path. Waiting on the full-time presentation and checklist." },
      { id: "track-recruiter", category: "paths", draft: "newhire", soon: true, icon: "search", color: "teal", title: "Recruiter track", summary: "After the new hire path: the full interviewing process, start to finish, recorded, from sourcing to a submittal." },
      { id: "track-am", category: "paths", draft: "newhire", soon: true, icon: "hands", color: "purple", title: "Account Manager track", summary: "After the new hire path: what account managers need to know." },
      {
        id: "setup-windows365", kind: "guide", category: "setup", icon: "monitor", color: "navy",
        title: "Windows 365 Setup", minutes: 10,
        pdf: "assets/training/w365/Windows_365_Setup_Guide.pdf",   // "Download as PDF" gives this file
        summary: "Install Windows 365 and connect to the shared BlueAgent cloud PC. Ten simple steps, once per computer.",
        modules: [
          { id: "before", title: "Before you begin", steps: [
            { id: "intro", type: "content", visual: "hello:navy",
              title: "Windows 365 Setup",
              text: "Ten simple steps, about ten minutes, and you only do it once per computer. Every screen has a screenshot, so you always know where to click.",
              chips: ["Install", "Sign in", "Pin it", "Every day"] },
            { id: "account", type: "action",
              title: "Which account to use",
              text: "You'll sign in only with the shared account blueagent@hunterrecruitment.net. Never use your own account.",
              bullets: ["Message Juan Rochin before you start", "He'll send you the password, then a text code when you sign in"],
              callout: { tone: "warn", text: "Never share the password or the code with anyone, and never save the password in a document." },
              confirm: "I messaged Juan and I'm ready" }
          ] },
          { id: "install", title: "Install", steps: [
            { id: "s01", type: "content", title: "Click the Start button",
              text: "It's the Windows logo at the bottom of your screen.",
              image: { src: "assets/training/w365/w365-01.jpg", alt: "Windows taskbar with the Start button highlighted" } },
            { id: "s02", type: "content", title: "Open the Microsoft Store",
              text: "Type Microsoft Store in the search box and open it.",
              image: { src: "assets/training/w365/w365-02.jpg", alt: "Start search showing Microsoft Store" } },
            { id: "s03", type: "content", title: "Click the Store's search bar",
              text: "It's at the top of the Microsoft Store window.",
              image: { src: "assets/training/w365/w365-03.jpg", alt: "Search bar at the top of the Microsoft Store" } },
            { id: "s04", type: "content", title: "Search Windows 365",
              text: "Type Windows 365 and select Windows 365 – App.",
              image: { src: "assets/training/w365/w365-04.jpg", alt: "Store search results with Windows 365 App highlighted" } },
            { id: "s05", type: "action", title: "Get, then Open",
              text: "Click Get. When it finishes installing, click Open.",
              image: { src: "assets/training/w365/w365-05.jpg", alt: "Windows 365 install screen with the Open button" },
              confirm: "Windows 365 is installed and open" }
          ] },
          { id: "signin", title: "Sign in", steps: [
            { id: "s06", type: "content", title: "Use another account",
              text: "Click Use another account. Don't pick your own name, even if it shows up.",
              image: { src: "assets/training/w365/w365-06.jpg", alt: "Pick an account screen with Use another account highlighted" } },
            { id: "s07", type: "content", title: "Enter the BlueAgent email and password",
              text: "Enter blueagent@hunterrecruitment.net and the password Juan sent you. When it asks you to verify, choose Text, then let Juan know.",
              images: [
                { src: "assets/training/w365/w365-07a.jpg", alt: "Microsoft sign-in screen asking for the email address" },
                { src: "assets/training/w365/w365-07b.jpg", alt: "Verify your identity screen with the Text option highlighted" }
              ] },
            { id: "s08", type: "action", title: "Enter the code",
              text: "Type the code Juan sends you and click Verify.",
              image: { src: "assets/training/w365/w365-08.jpg", alt: "Enter code screen with the code box highlighted" },
              confirm: "I'm signed in" }
          ] },
          { id: "pin", title: "Pin it", steps: [
            { id: "s09", type: "action", title: "Pin it to the taskbar",
              text: "In Start, right-click Windows 365 and choose Pin to taskbar, so it's always one click away.",
              image: { src: "assets/training/w365/w365-09.jpg", alt: "Start menu right-click options for Windows 365" },
              callout: { tone: "info", text: "Choose Pin to taskbar (not Pin to Start)." },
              confirm: "Windows 365 is pinned to my taskbar" }
          ] },
          { id: "daily", title: "Every day", steps: [
            { id: "s10", type: "action", title: "Connect every day",
              text: "Open Windows 365 and click Connect. Enter the BlueAgent email and password, check Remember me, and click OK.",
              image: { src: "assets/training/w365/w365-10.jpg", alt: "Windows Security credentials window with Remember me and OK highlighted" },
              confirm: "I connected to the cloud PC" },
            { id: "done", type: "complete",
              title: "You're all set!",
              text: "Windows 365 is ready on this computer. Questions or stuck? Contact Juan Rochin." }
          ] }
        ]
      }
    ]
  };
})();
