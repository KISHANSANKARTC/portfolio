// Everything on the site comes from this file — edit text here, not in the components.
// Source: Kishan's portfolio brief (LinkedIn profile + project write-ups).

export const profile = {
  name: 'Kishan Sankar',
  role: 'AI Automation Engineer',
  titles: ['AI Automation Engineer', 'Agentic AI Developer', 'Voice AI Specialist'],
  location: 'Dubai, United Arab Emirates',
  email: 'kishansankar1082@gmail.com',
  links: [
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/kishan-sankar-45b47a1b3/' },
    { label: 'GitHub', href: 'https://github.com/KISHANSANKARTC' },
  ],
  philosophy: 'Don’t just automate tasks. Build intelligent systems that solve business problems.',
  intro: [
    'I’m an AI Automation Engineer with 3+ years of experience designing, developing and implementing intelligent automation systems, AI agents, voice AI solutions and business process automation.',
    'My work goes beyond basic workflows. I deliver complete automation solutions — understanding the business problem, finding what to automate, designing the architecture, building workflows, integrating APIs and AI models, handling exceptions, testing and deploying.',
    'I work hands-on with Make.com, Zapier, n8n, Vapi, Claude, OpenAI, Python, Supabase and a range of CRM and business platforms — focused on scalable, reliable systems that remove manual work.',
  ],
  statement:
    'I build intelligent AI systems that transform the way businesses operate. From agentic AI and voice automation to large-scale workflows and API integrations, I turn complex business problems into scalable, reliable and practical technology. I don’t just build automations — I engineer systems that make businesses smarter, faster and more efficient.',
}

export const marquee = ['Agentic AI', 'Voice AI', 'n8n', 'Make.com', 'Zapier', 'Claude', 'OpenAI', 'Vapi', 'Supabase', 'REST APIs', 'Webhooks', 'React']

export const stats = [
  { value: 3, suffix: '+', label: 'Years in AI & automation' },
  // The brief marks this as a cumulative claim "subject to project records and verification".
  { value: 1000, suffix: '+', label: 'Workflows across Make.com, Zapier & n8n' },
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
      'Build AI recruitment and candidate-screening systems, including voice-based recruitment with Vapi.',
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

// Architecture diagrams: nodes on a 1000×420 canvas, edges between node ids.
const flows = {
  onyx: {
    title: 'Onyx AI — recruitment pipeline',
    nodes: [
      { id: 'in', x: 40, y: 70, label: 'Jobs & candidates', sub: 'Sourcing · ATS' },
      { id: 'cv', x: 290, y: 70, label: 'CV processing', sub: 'n8n · LLM parsing' },
      { id: 'score', x: 540, y: 70, label: 'Scoring & ranking', sub: 'Claude · OpenAI' },
      { id: 'sara', x: 790, y: 70, label: 'Sara voice interview', sub: 'Vapi' },
      { id: 'comms', x: 540, y: 270, label: 'Scheduling & comms', sub: 'Make.com · webhooks' },
      { id: 'rec', x: 790, y: 270, label: 'Recruiter review', sub: 'Human-in-the-loop' },
      { id: 'db', x: 290, y: 270, label: 'Shortlist & ATS', sub: 'Supabase · React' },
    ],
    edges: [['in', 'cv'], ['cv', 'score'], ['score', 'sara'], ['score', 'comms'], ['sara', 'rec'], ['rec', 'db'], ['comms', 'db']],
  },
  agent: {
    title: 'Agentic AI — tool-calling loop',
    nodes: [
      { id: 'trig', x: 40, y: 170, label: 'Trigger', sub: 'Webhook · form · event' },
      { id: 'llm', x: 290, y: 170, label: 'AI agent', sub: 'Claude · OpenAI' },
      { id: 'tools', x: 540, y: 50, label: 'Tools', sub: 'APIs · DB · CRM' },
      { id: 'err', x: 540, y: 290, label: 'Fallback & retry', sub: 'Error handling' },
      { id: 'out', x: 540, y: 170, label: 'Structured output', sub: 'JSON schema' },
      { id: 'human', x: 790, y: 170, label: 'Human approval', sub: 'Checkpoint' },
      { id: 'act', x: 790, y: 50, label: 'Action', sub: 'CRM · email · ATS' },
    ],
    edges: [['trig', 'llm'], ['llm', 'tools'], ['tools', 'llm'], ['llm', 'out'], ['out', 'human'], ['human', 'act'], ['tools', 'err'], ['err', 'llm']],
  },
  workflow: {
    title: 'Business workflow — event to document',
    nodes: [
      { id: 'ev', x: 40, y: 70, label: 'Business event', sub: 'HubSpot · Monday.com' },
      { id: 'hook', x: 290, y: 70, label: 'Webhook trigger', sub: 'Make · Zapier · n8n' },
      { id: 'route', x: 540, y: 70, label: 'Transform & route', sub: 'Conditional logic' },
      { id: 'doc', x: 790, y: 70, label: 'Generate document', sub: 'Contract · invoice' },
      { id: 'sync', x: 790, y: 270, label: 'Sync & notify', sub: 'Airtable · Notion' },
      { id: 'mon', x: 540, y: 270, label: 'Retry & monitor', sub: 'Alerts · logs' },
    ],
    edges: [['ev', 'hook'], ['hook', 'route'], ['route', 'doc'], ['doc', 'sync'], ['route', 'mon'], ['mon', 'route']],
  },
}
export const architectures = [flows.onyx, flows.agent, flows.workflow]

export const projects = [
  {
    id: 'onyx',
    flagship: true,
    title: 'Onyx AI',
    subtitle: 'AI-powered recruitment platform',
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
      'Sara, the AI voice recruiter — Vapi + LLM conversational intelligence, dynamic interviews, structured outputs, English & Saudi Arabic requirements.',
      'Agentic AI and orchestration — Claude and OpenAI in workflows, API tool integrations, multi-step agents, error handling and human-in-the-loop.',
      'Application and backend — React and Supabase functionality, database structures, REST APIs, webhooks, authentication and backend automation.',
    ],
    capabilities: ['AI CV analysis', 'Candidate scoring & ranking', 'AI recruitment insights', 'Interview scheduling', 'Voice AI interviews', 'Recruiter evaluation', 'Pipeline management', 'CRM & ATS integrations', 'AI-assisted shortlisting'],
    stack: ['React', 'TypeScript', 'Supabase', 'PostgreSQL', 'n8n', 'Make.com', 'Vapi', 'Claude', 'OpenAI', 'REST APIs', 'Webhooks', 'Lovable'],
    demonstrates: [
      'Contributing to an AI-powered SaaS product.',
      'AI agents applied in a real business domain.',
      'Voice AI integrated with recruitment processes.',
      'Frontend, backend and automation platforms working together.',
    ],
    flow: flows.onyx,
  },
  {
    id: 'sara',
    title: 'Sara',
    subtitle: 'AI voice recruiter',
    category: ['Voice AI', 'Conversational AI', 'Recruitment Automation'],
    overview:
      'An AI-powered voice recruiter that holds natural conversations with candidates and collects structured recruitment information.',
    problem: 'Early-stage candidate conversations take recruiter time and produce unstructured notes.',
    solution: 'A conversational voice agent that runs the interview naturally and hands structured data to the recruitment backend.',
    capabilities: ['Natural voice conversations', 'AI-driven interviews', 'Dynamic question generation', 'Context-aware responses', 'Structured interview data', 'Backend integration', 'Automated interview workflows', 'English & Saudi Arabic requirements'],
    stack: ['Vapi', 'OpenAI', 'Claude', 'APIs', 'Webhooks', 'n8n'],
  },
  {
    id: 'agents',
    title: 'AI Agents',
    subtitle: 'Claude & OpenAI agent workflows',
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
    category: ['Business Process Automation', 'Workflow Engineering'],
    overview:
      'Automation workflows built and deployed across Make.com, Zapier and n8n — 1,000+ cumulatively — covering HR, recruitment, marketing and operations.',
    capabilities: ['Onboarding & offboarding', 'Recruitment & outsourcing', 'Interview coordination', 'Attendance management', 'Marketing & social automation', 'Data sync & documents', 'CRM automation', 'Error handling & retries', 'Monitoring & optimisation'],
    stack: ['Make.com', 'Zapier', 'n8n', 'Webhooks', 'APIs'],
    flow: flows.workflow,
  },
  {
    id: 'crm',
    title: 'Internal CRM',
    subtitle: 'CRM & business process automation',
    category: ['CRM Development', 'Business Automation'],
    overview: 'Internal CRM systems that cut manual admin work — automated contracts, invoices, data management and notifications.',
    capabilities: ['Contract generation', 'Invoice generation', 'CRM data management', 'Customer & employee data', 'Automated notifications', 'External app integrations'],
    stack: ['Monday.com', 'HubSpot', 'Airtable', 'Notion', 'Make.com', 'Zapier', 'APIs'],
  },
  {
    id: 'apis',
    title: 'API Integrations',
    subtitle: 'Third-party systems, connected',
    category: ['Backend Integration', 'API Engineering'],
    overview: 'Connecting business applications and services through APIs and webhooks — including connecting AI models to external business tools.',
    capabilities: ['REST APIs', 'Webhook development', 'Auth & authorization', 'JSON transformation', 'Database integration', 'Event-driven automation', 'Error handling & debugging'],
    stack: ['REST', 'Webhooks', 'JSON', 'Supabase', 'MySQL'],
  },
  {
    id: 'apps',
    title: 'AI Applications',
    subtitle: 'AI-powered app development',
    category: ['AI Applications', 'Full-Stack Development'],
    overview: 'AI-powered applications and prototypes — frontend, backend, database and workflow-connected tools.',
    capabilities: ['AI app development', 'Frontend & backend integration', 'Database-driven apps', 'AI business tools', 'Auth & app logic', 'UI development'],
    stack: ['Lovable', 'Supabase', 'React', 'Python', 'Django', 'Bubble.io', 'Claude Code', 'OpenAI'],
  },
]

export const expertise = [
  { area: 'AI & Agentic AI', items: ['Claude & Claude Code', 'OpenAI / GPT', 'AI agent development', 'Agentic architecture', 'Tool & function calling', 'Prompt engineering', 'Context management', 'LLM orchestration', 'Structured outputs', 'Human-in-the-loop'] },
  { area: 'Workflow Automation', items: ['Make.com', 'n8n', 'Zapier', 'Multi-step architecture', 'Conditional logic', 'Webhooks', 'Data transformation', 'Error handling', 'Retries', 'Monitoring'] },
  { area: 'Voice AI', items: ['Vapi', 'Conversational AI', 'Voice agents', 'AI interview systems', 'Dynamic flows', 'Voice tool integrations'] },
  { area: 'Programming', items: ['Python', 'Django', 'React', 'TypeScript', 'JavaScript', 'HTML & CSS'] },
  { area: 'API & Backend', items: ['REST APIs', 'Webhooks', 'JSON', 'API auth', 'Supabase', 'MySQL', 'Event-driven architecture'] },
  { area: 'CRM & Platforms', items: ['Monday.com', 'HubSpot', 'Airtable', 'Notion', 'Bubble.io', 'Lovable', 'Power BI'] },
]

export const approach = [
  'Understand the business problem',
  'Identify repetitive, inefficient processes',
  'Analyse the existing systems',
  'Design the automation architecture',
  'Select the right AI model & technology',
  'Build the workflows & integrations',
  'Add AI reasoning & tool-calling',
  'Add error handling, retries & approvals',
  'Test the complete system',
  'Deploy, monitor & optimise',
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
