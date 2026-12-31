// Everything on the site comes from this file — edit text here, not in the components.
// Source: Kishan's portfolio brief (LinkedIn profile + project write-ups).

export const profile = {
  name: 'Kishan Sankar',
  role: 'AI Automation Engineer',
  titles: ['Forward Deployed AI Engineer', 'AI Automation Engineer', 'Agentic AI Developer', 'Voice AI Specialist'],
  location: 'Dubai, United Arab Emirates',
  email: 'kishansankar1082@gmail.com',
  cv: 'Kishan-Sankar-CV.pdf', // file in the public folder; replace it there to update the CV
  links: [
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/kishan-sankar-45b47a1b3/' },
    { label: 'GitHub', href: 'https://github.com/KISHANSANKARTC' },
  ],
  philosophy: 'Don’t just automate tasks. Build intelligent systems that solve business problems.',
  intro: [
    'I’m an AI Automation Engineer with 3+ years of experience designing, developing and implementing intelligent automation systems, AI agents, voice AI solutions and business process automation.',
    'My work goes beyond basic workflows. I deliver complete automation solutions — understanding the business problem, finding what to automate, designing the architecture, building workflows, integrating APIs and AI models, handling exceptions, testing and deploying.',
    'I work hands-on with Make.com, Zapier, n8n, Claude, OpenAI, Python, Supabase and a range of CRM and business platforms — focused on scalable, reliable systems that remove manual work.',
  ],
  statement:
    'I build intelligent AI systems that transform the way businesses operate. From agentic AI and voice automation to large-scale workflows and API integrations, I turn complex business problems into scalable, reliable and practical technology. I don’t just build automations — I engineer systems that make businesses smarter, faster and more efficient.',
}

export const marquee = ['Agentic AI', 'Voice AI', 'n8n', 'Make.com', 'Zapier', 'Claude', 'OpenAI', 'Supabase', 'REST APIs', 'Webhooks', 'React']

export const stats = [
  { value: 3, suffix: '+', label: 'Years in AI & automation' },
  { value: 4, suffix: '', label: 'Roles across UAE & India' },
  { value: 7, suffix: '', label: 'Major projects & implementations' },
  { value: 3, suffix: '', label: 'Automation platforms mastered' },
]

export const experience = [
  {
    company: 'Marc Ellis',
    role: 'AI Automation Engineer',
    period: 'Sep 2025 — Present',
    place: 'Dubai, UAE',
    summary: 'AI-powered business applications, recruitment automation, voice agents, workflow orchestration and large-scale business process automation.',
    points: [
      'Design and build end-to-end automation systems with n8n, Make.com and other platforms.',
      'Develop AI agents on Claude and OpenAI that work with external tools, APIs, databases and business apps.',
      'Build AI recruitment and candidate-screening systems, including voice-based recruitment on our in-house calling system.',
      'Automate CV processing, candidate evaluation, interview and recruitment workflows.',
      'Integrate REST APIs, webhooks, databases and services; backend logic with Supabase.',
      'Own workflow reliability: exception handling, monitoring and optimisation.',
    ],
  },
  {
    company: 'digiPanda',
    role: 'AI Automation Engineer',
    period: 'Jun 2025 — Aug 2025',
    place: 'Uttar Pradesh, India',
    summary: 'Workflow automation, third-party integrations and AI-powered process optimisation.',
    points: [
      'Developed workflow automation solutions for business processes.',
      'Built API-driven workflows and automated operational tasks.',
      'Worked on AI integrations and process optimisation.',
    ],
  },
  {
    company: 'Msquare Automation Solutions',
    role: 'Automation Engineer',
    period: 'May 2023 — May 2025',
    place: 'Kozhikode, India',
    summary: 'Business process automation for clients — from requirements to working systems.',
    points: [
      'Built workflows with Make.com and Zapier for recruitment, onboarding and operations.',
      'Integrated CRMs, business applications and external APIs.',
      'Worked on internal CRM solutions and automated document generation.',
      'Developed AI-powered chatbots and business automation solutions.',
      'Translated client requirements into technical solutions.',
    ],
  },
  {
    company: 'Luminar Technolab',
    role: 'Intern — Software Development',
    period: 'Sep 2022 — Apr 2023',
    place: 'Kozhikode, India',
    summary: 'Practical software development and technical problem-solving foundations.',
    points: ['Gained practical exposure to software development.', 'Built foundational programming and application development skills.'],
  },
]

// Architecture diagrams. `run` is the job that plays through the diagram: which step it reaches and
// the line shown under it. The positions live in components/Flow.jsx.
const flows = {
  agent: {
    id: 'agent',
    title: 'Agentic AI — tool-calling loop',
    nodes: [
      { id: 'trig', label: 'Trigger', sub: 'Webhook · form · event' },
      { id: 'llm', label: 'AI agent', sub: 'Claude · OpenAI' },
      { id: 'tools', label: 'Tools', sub: 'APIs · DB · CRM' },
      { id: 'err', label: 'Fallback & retry', sub: 'Error handling' },
      { id: 'out', label: 'Structured output', sub: 'JSON schema' },
      { id: 'human', label: 'Human approval', sub: 'Checkpoint' },
      { id: 'act', label: 'Action', sub: 'CRM · email · ATS' },
    ],
    paper: { title: 'New email', rows: [0, 0, 0], done: 'Replied' },
    run: [
      { to: 'trig', say: 'A new email comes in.' },
      { to: 'llm', say: 'The agent reads it and makes a plan.' },
      { to: 'tools', say: 'It asks the CRM for details. No answer.', bad: true },
      { to: 'err', say: 'The failure is caught, not ignored.' },
      { to: 'llm', say: 'The agent tries again.' },
      { to: 'tools', say: 'This time the CRM answers.' },
      { to: 'llm', say: 'Now the agent has what it needs.' },
      { to: 'out', say: 'The result becomes clean, checked data.' },
      { to: 'human', say: 'You look at it and approve.', wait: true },
      { to: 'act', say: 'Done. Reply sent and CRM updated.' },
    ],
  },
  workflow: {
    id: 'workflow',
    title: 'Business workflow — event to document',
    nodes: [
      { id: 'ev', label: 'Business event', sub: 'HubSpot · Monday.com' },
      { id: 'hook', label: 'Webhook trigger', sub: 'Make · Zapier · n8n' },
      { id: 'route', label: 'Transform & route', sub: 'Conditional logic' },
      { id: 'mon', label: 'Retry & monitor', sub: 'Alerts · logs' },
      { id: 'doc', label: 'Generate document', sub: 'Contract · invoice' },
      { id: 'sync', label: 'Sync & notify', sub: 'Airtable · Notion' },
    ],
    paper: { title: 'Contract', rows: [1, 2, 5], done: 'Sent' },
    run: [
      { to: 'ev', say: 'A deal is marked as won.' },
      { to: 'hook', say: 'The workflow starts by itself.' },
      { to: 'route', say: 'One service is busy, so this try fails.', bad: true },
      { to: 'mon', say: 'The problem is logged and a retry is set.' },
      { to: 'route', say: 'The second try goes through.' },
      { to: 'doc', say: 'The contract is written.' },
      { to: 'sync', say: 'Done. Records updated and the team told.' },
    ],
  },
}
export const architectures = [flows.agent, flows.workflow]

export const projects = [
  {
    id: 'onyx',
    flagship: true,
    title: 'Onyx AI',
    subtitle: 'AI-powered recruitment platform',
    short: 'Takes hiring from sourcing and screening to AI voice interviews and evaluation in one platform.', // on the project card
    category: ['AI Recruitment', 'Agentic AI', 'ATS', 'Workflow Automation'],
    role: 'AI Automation Engineer · AI Agent Developer · Platform Development Contributor',
    overview:
      'An AI-powered recruitment platform that streamlines the full hiring lifecycle — from sourcing and screening to AI voice interviews and recruiter evaluation — through intelligent automation and AI-driven candidate assessment.',
    problem:
      'Traditional recruitment involves significant manual effort: CV screening, candidate communication, interview coordination and candidate evaluation.',
    solution:
      'An intelligent recruitment ecosystem combining AI, voice technology, workflow automation and application development to streamline recruitment operations.',
    responsibilities: [
      'AI recruitment system development — automating sourcing, screening and evaluation; job-requirement-based candidate matching.',
      'AI CV screening and candidate evaluation — automated CV processing, AI-assisted scoring, structured assessments and AI-generated insights.',
      'Sara, the AI voice recruiter — natural voice conversations, dynamic interviews, structured outputs, English & Saudi Arabic requirements.',
      'Agentic AI and orchestration — multi-step agents that use business tools, with error handling and human-in-the-loop.',
      'Application and backend — product features, data structures, authentication and backend automation.',
    ],
    capabilities: ['AI CV analysis', 'Candidate scoring & ranking', 'AI recruitment insights', 'Interview scheduling', 'Voice AI interviews', 'Recruiter evaluation', 'Pipeline management', 'CRM & ATS integrations', 'AI-assisted shortlisting'],
    // no `stack` here on purpose: company work, its technologies are not shared
    demonstrates: [
      'Contributing to an AI-powered SaaS product.',
      'AI agents applied in a real business domain.',
      'Voice AI integrated with recruitment processes.',
      'Frontend, backend and automation platforms working together.',
    ],
  },
  {
    id: 'sara',
    title: 'Sara',
    subtitle: 'AI voice recruiter',
    short: 'Holds natural conversations with candidates and turns their answers into structured data.', // on the project card
    category: ['Voice AI', 'Conversational AI', 'Recruitment Automation'],
    overview:
      'An AI-powered voice recruiter that holds natural conversations with candidates and collects structured recruitment information.',
    problem: 'Early-stage candidate conversations take recruiter time and produce unstructured notes.',
    solution: 'A conversational voice agent that runs the interview naturally and hands structured data to the recruitment backend.',
    capabilities: ['Natural voice conversations', 'AI-driven interviews', 'Dynamic question generation', 'Context-aware responses', 'Structured interview data', 'Backend integration', 'Automated interview workflows', 'English & Saudi Arabic requirements'],
    stack: ['In-house calling system', 'OpenAI', 'Claude', 'APIs', 'Webhooks', 'n8n'],
  },
  {
    id: 'agents',
    title: 'AI Agents',
    subtitle: 'Claude & OpenAI agent workflows',
    short: 'Agents that carry out real business tasks with your tools, not just generate text.', // on the project card
    category: ['Agentic AI', 'LLM Engineering', 'AI Orchestration'],
    overview: 'Agent workflows that go beyond Q&A chatbots — agents that perform meaningful business tasks, not just generate text.',
    capabilities: ['Tool calling', 'LLM decision-making', 'Prompt engineering & context management', 'API-connected agents', 'Structured outputs', 'Multi-step workflows', 'Human-in-the-loop approvals', 'Fallbacks & exception handling'],
    stack: ['Claude', 'OpenAI', 'n8n', 'REST APIs', 'JSON'],
    flow: flows.agent,
  },
  {
    id: 'workflows',
    title: 'Workflow Automation',
    subtitle: 'Large-scale business process automation',
    short: 'Workflows across Make.com, Zapier and n8n for HR, recruitment, marketing and operations.', // on the project card
    category: ['Business Process Automation', 'Workflow Engineering'],
    overview:
      'Automation workflows built and deployed across Make.com, Zapier and n8n, covering HR, recruitment, marketing and operations.',
    capabilities: ['Onboarding & offboarding', 'Recruitment & outsourcing', 'Interview coordination', 'Attendance management', 'Marketing & social automation', 'Data sync & documents', 'CRM automation', 'Error handling & retries', 'Monitoring & optimisation'],
    stack: ['Make.com', 'Zapier', 'n8n', 'Webhooks', 'APIs'],
    flow: flows.workflow,
  },
  {
    id: 'crm',
    title: 'Internal CRM',
    subtitle: 'CRM & business process automation',
    short: 'Contracts, invoices, data and notifications handled automatically, so there is less admin.', // on the project card
    category: ['CRM Development', 'Business Automation'],
    overview: 'Internal CRM systems that cut manual admin work — automated contracts, invoices, data management and notifications.',
    capabilities: ['Contract generation', 'Invoice generation', 'CRM data management', 'Customer & employee data', 'Automated notifications', 'External app integrations'],
    stack: ['Monday.com', 'HubSpot', 'Airtable', 'Notion', 'Make.com', 'Zapier', 'APIs'],
  },
  {
    id: 'apis',
    title: 'API Integrations',
    subtitle: 'Third-party systems, connected',
    short: 'Business apps and AI models connected to each other through APIs and webhooks.', // on the project card
    category: ['Backend Integration', 'API Engineering'],
    overview: 'Connecting business applications and services through APIs and webhooks — including connecting AI models to external business tools.',
    capabilities: ['REST APIs', 'Webhook development', 'Auth & authorization', 'JSON transformation', 'Database integration', 'Event-driven automation', 'Error handling & debugging'],
    stack: ['REST', 'Webhooks', 'JSON', 'Supabase', 'MySQL'],
  },
  {
    id: 'apps',
    title: 'AI Applications',
    subtitle: 'AI-powered app development',
    short: 'Working apps and prototypes with frontend, backend, database and AI joined up.', // on the project card
    category: ['AI Applications', 'Full-Stack Development'],
    overview: 'AI-powered applications and prototypes — frontend, backend, database and workflow-connected tools.',
    capabilities: ['AI app development', 'Frontend & backend integration', 'Database-driven apps', 'AI business tools', 'Auth & app logic', 'UI development'],
    stack: ['Supabase', 'React', 'Python', 'Django', 'Bubble.io', 'Claude Code', 'OpenAI'],
  },
]

export const expertise = [
  { area: 'AI & Agentic AI', items: ['Claude & Claude Code', 'OpenAI / GPT', 'AI agent development', 'Agentic architecture', 'Tool & function calling', 'Prompt engineering', 'Context management', 'LLM orchestration', 'Structured outputs', 'Human-in-the-loop'] },
  { area: 'Workflow Automation', items: ['Make.com', 'n8n', 'Zapier', 'Multi-step architecture', 'Conditional logic', 'Webhooks', 'Data transformation', 'Error handling', 'Retries', 'Monitoring'] },
  { area: 'Voice AI', items: ['Conversational AI', 'Voice agents', 'AI interview systems', 'Dynamic flows', 'Voice tool integrations'] },
  { area: 'Programming', items: ['Python', 'Django', 'React', 'TypeScript', 'JavaScript', 'HTML & CSS'] },
  { area: 'API & Backend', items: ['REST APIs', 'Webhooks', 'JSON', 'API auth', 'Supabase', 'MySQL', 'Event-driven architecture'] },
  { area: 'CRM & Platforms', items: ['Monday.com', 'HubSpot', 'Airtable', 'Notion', 'Bubble.io', 'Power BI'] },
]

export const approach = [
  { icon: 'target', title: 'Understand the business problem', text: 'I ask what hurts, who it hurts and what a good result looks like.' },
  { icon: 'cycle', title: 'Identify repetitive, inefficient processes', text: 'I follow the work step by step and mark every copy, chase and wait.' },
  { icon: 'grid', title: 'Analyse the existing systems', text: 'CRM, sheets, inbox and documents: what each one holds and how it can connect.' },
  { icon: 'flow', title: 'Design the automation architecture', text: 'A clear map of triggers, data, decisions and people before any building starts.' },
  { icon: 'spark', title: 'Select the right AI model & technology', text: 'The simplest tool that does the job well, not the most fashionable one.' },
  { icon: 'plug', title: 'Build the workflows & integrations', text: 'Working pieces early, joined together through APIs and webhooks.' },
  { icon: 'brain', title: 'Add AI reasoning & tool-calling', text: 'Agents that read, decide and act where fixed rules are not enough.' },
  { icon: 'shield', title: 'Add error handling, retries & approvals', text: 'When something fails it retries, falls back or asks a person.' },
  { icon: 'layers', title: 'Test the complete system', text: 'Real cases and awkward ones, checked with the people who will use it.' },
  { icon: 'rocket', title: 'Deploy, monitor & optimise', text: 'It goes live, I watch it run and I keep improving it.' },
]

export const whyHire = [
  { title: 'I solve business problems', text: 'I understand operational challenges and translate requirements into working technical solutions.' },
  { title: 'I build end-to-end', text: 'AI models, automation platforms, APIs, databases, backend logic and interfaces — across the whole stack.' },
  { title: 'Production experience', text: 'Real recruitment systems, voice agents and operational workflows — not just theoretical AI.' },
  { title: 'AI + automation', text: 'I combine LLMs, AI agents, workflow automation and business apps into practical solutions.' },
  { title: 'I integrate anything', text: 'Different platforms connected through APIs, webhooks and custom integration logic.' },
  { title: 'Reliability first', text: 'Error handling, monitoring, retries, fallbacks and human oversight are part of the design.' },
  { title: 'Full lifecycle', text: 'From requirements and architecture to implementation, testing and deployment.' },
  { title: 'Always learning', text: 'Hands-on with emerging AI — Claude, agentic systems and modern development platforms.' },
]

export const certifications = [{ name: 'Claude Certified Developer', note: 'Practical skills in Claude-based AI development.' }]

export const education = { degree: 'B.Tech — Computer Engineering', school: 'KMCT College of Engineering', year: '2021' }

// Illustrative demo scripts (sample data, clearly labelled on the page).
export const saraDemo = {
  role: 'Operations Coordinator',
  lines: [
    ['sara', 'Hi, this is Sara from the recruitment team. Is now a good time to talk about the Operations Coordinator role?'],
    ['cand', 'Yes, sure.'],
    ['sara', 'Great. How many years of experience do you have in operations?'],
    ['cand', 'About four years, mostly in logistics.'],
    ['sara', 'Thanks. And what is your current notice period?'],
    ['cand', 'One month.'],
    ['sara', 'Perfect — I’ll pass this to the recruiter and we’ll be in touch about next steps.'],
  ],
  output: { role: 'Operations Coordinator', experience_years: 4, domain: 'Logistics', notice_period: '1 month', next_step: 'Recruiter review' },
}

export const agentDemo = {
  task: 'Screen new applicants for the Sales Executive role',
  steps: [
    { kind: 'tool', text: 'fetch_applications(job_id: "sales-exec")', result: 'applications received' },
    { kind: 'tool', text: 'parse_cv(files)', result: 'CVs parsed to structured profiles' },
    { kind: 'think', text: 'Compare each profile with the job requirements', result: 'scores + reasons' },
    { kind: 'tool', text: 'score_candidates(requirements)', result: 'ranked shortlist (JSON)' },
    { kind: 'human', text: 'Request recruiter approval', result: 'approved' },
    { kind: 'tool', text: 'update_ats() · send_invites()', result: 'ATS updated · invites sent' },
  ],
}

// "Your company, automated": captions for the four stages of the 3D company.
export const story = [
  { title: 'Today, people are the integration', text: 'Someone copies data between apps, chases approvals and re-types the same details. Work queues up at every desk.' },
  { title: 'I join your team', text: 'As a forward deployed engineer I sit with the people doing the work, map each process and find what can run without them.' },
  { title: 'I connect your systems', text: 'AI agents and workflows link your CRM, inbox, documents and calls through APIs and webhooks.' },
  { title: 'The repetitive work runs itself', text: 'Requests are handled as they arrive. Your people approve the exceptions and get their time back.' },
]

// Example processes: [step, minutes, done by a person?]. Timings are illustrative and labelled so on the page.
export const processes = [
  { dept: 'Recruitment', event: 'A CV arrives for an open role',
    manual: [['Open and read the CV', 10, 1], ['Compare with the job', 12, 1], ['Type details into the ATS', 8, 1], ['Call to arrange an interview', 15, 1], ['Send confirmations', 5, 1]],
    auto: [['Read and score the CV', 1], ['Update the ATS', 1], ['Recruiter approves', 3, 1], ['Book and confirm', 1]] },
  { dept: 'Sales', event: 'A lead fills in your website form',
    manual: [['Notice the email', 20, 1], ['Look up the company', 10, 1], ['Add it to the CRM', 6, 1], ['Write a reply', 12, 1], ['Set a reminder', 2, 1]],
    auto: [['Enrich and qualify', 1], ['Create the CRM record', 1], ['Rep approves the reply', 3, 1], ['Send and schedule', 1]] },
  { dept: 'Finance', event: 'A deal closes and needs an invoice',
    manual: [['Ask for the deal details', 15, 1], ['Fill in the template', 12, 1], ['Check the numbers', 8, 1], ['Email the client', 5, 1], ['Log it in the sheet', 5, 1]],
    auto: [['Pull the deal from the CRM', 1], ['Generate the invoice', 1], ['Finance approves', 3, 1], ['Send and log it', 1]] },
  { dept: 'Support', event: 'A customer asks where their order is',
    manual: [['Ticket waits in the inbox', 25, 1], ['Find the order', 6, 1], ['Ask another team', 14, 1], ['Write the answer', 6, 1]],
    auto: [['Understand the question', 1], ['Look up the order', 1], ['Agent checks the reply', 2, 1], ['Send and tag', 1]] },
  { dept: 'Marketing', event: 'A new post is ready to publish',
    manual: [['Resize for each channel', 15, 1], ['Write each caption', 20, 1], ['Post one by one', 12, 1], ['Update the calendar', 5, 1]],
    auto: [['Draft each caption', 1], ['Prepare the formats', 1], ['Marketer approves', 4, 1], ['Publish and log', 1]] },
  { dept: 'HR', event: 'A new employee signs their contract',
    manual: [['Create the accounts', 25, 1], ['Prepare the documents', 20, 1], ['Email each team', 10, 1], ['Update HR records', 8, 1]],
    auto: [['Create accounts', 2], ['Generate documents', 1], ['HR reviews', 4, 1], ['Notify and record', 1]] },
]

export const savingsDefaults = { people: 10, hours: 8, rate: 60, share: 60 }

// "What is slowing you down?": flow steps are [step, person who stays in control?].
export const problems = [
  { icon: 'plug', pain: 'We copy data between apps', title: 'Type it once, see it everywhere',
    text: 'I connect your CRM, sheets and tools through APIs and webhooks, so a change in one place updates the rest.',
    flow: [['Record changes'], ['Data is checked and matched'], ['Every app is updated'], ['Mismatches are flagged', 'Your team decides']],
    result: 'one version of the truth and no re-typing.' },
  { icon: 'wave', pain: 'We are too slow to reply', title: 'A reply is ready while the lead is still warm',
    text: 'An AI agent reads each message, looks up the customer and drafts the answer. Your team approves it before it goes out.',
    flow: [['Message arrives'], ['Agent finds the context'], ['Reply is drafted'], ['Reply is sent', 'Your team approves']],
    result: 'faster replies, still in your own voice.' },
  { icon: 'target', pain: 'Hiring takes too long', title: 'Recruiters talk to the right people first',
    text: 'I have built CV screening, AI voice interviews and interview booking for recruitment, so I know where the hours go.',
    flow: [['CV arrives'], ['Scored against the job'], ['AI voice screening call'], ['Interview is booked', 'Recruiter chooses']],
    result: 'a ranked shortlist with reasons, not a pile of CVs.' },
  { icon: 'layers', pain: 'Paperwork eats our day', title: 'Contracts and invoices write themselves',
    text: 'Documents are filled from the data you already have, then sent, stored and logged.',
    flow: [['Deal is agreed'], ['Details are pulled in'], ['Document is generated'], ['Sent and filed', 'Your team signs off']],
    result: 'fewer mistakes and nothing waiting on a template.' },
  { icon: 'spark', pain: 'We want AI but do not know where to start', title: 'Start with one process that pays back',
    text: 'I sit with your team, map how work really moves and pick the first process worth automating. Then I build it.',
    flow: [['Watch the real process'], ['Find the biggest waste'], ['Pick one to fix', 'You choose'], ['Build, test, go live']],
    result: 'a working system, not a slide deck.' },
  { icon: 'shield', pain: 'Our automations keep breaking', title: 'Built to fail safely',
    text: 'I rebuild fragile workflows with error handling, retries, monitoring and a human checkpoint where it matters.',
    flow: [['Step fails'], ['Retried automatically'], ['Fallback takes over'], ['Alert with the cause', 'Your team is told']],
    result: 'automation you can trust when nobody is watching.' },
]
