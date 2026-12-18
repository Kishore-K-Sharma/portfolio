// ── Commercial-intent content for /hire ──────────────────────────────────────
// Kept as data so the rendered page and its JSON-LD are generated from one
// source. If these drift apart, structured data starts describing a page that
// no longer exists — which is worse than having none.

export interface ServiceOffer {
  slug: string;
  title: string;
  /** One line a buyer scanning the page can act on. */
  summary: string;
  /** Concrete deliverables — what actually lands at the end. */
  deliverables: string[];
  /** Search phrases a buyer scoping this work would realistically type. */
  intent: string[];
  /** Slug of a published note that demonstrates this capability, if any. */
  proof?: string;
}

export const SERVICES: ServiceOffer[] = [
  {
    slug: "legacy-migration",
    title: "Legacy migration & version upgrades",
    summary:
      "Moving a system off a version that is out of support, without a rewrite and without a freeze on feature work.",
    deliverables: [
      "Dependency and breaking-change audit before any code moves",
      "Incremental migration plan with a working build at every step",
      "Upgrade executed behind flags, shipped in slices rather than one cutover",
      "Regression suite covering the paths the upgrade actually touches",
    ],
    intent: [
      "Java 8 to 17 migration",
      "Java 21 virtual threads",
      "Angular 17 to 21 upgrade",
      "Spring Boot 3 migration",
    ],
    proof: "java-8-to-17-microservice-migration",
  },
  {
    slug: "backend-architecture",
    title: "Backend architecture & microservices",
    summary:
      "Service boundaries, API contracts and data ownership for a platform that has outgrown the shape it started in.",
    deliverables: [
      "Service decomposition with explicit ownership and contracts",
      "API design reviewed against real consumer needs, not speculative ones",
      "Resilience wired in: timeouts, retries, circuit breakers, bulkheads",
      "Written architecture decision records your team keeps after I leave",
    ],
    intent: [
      "microservices consultant",
      "distributed systems architect",
      "API architecture review",
      "Spring Boot microservices",
    ],
    proof: "from-code-to-architecture",
  },
  {
    slug: "performance",
    title: "Performance & reliability work",
    summary:
      "Finding where latency and cost actually come from, then fixing the few things that matter instead of all of them.",
    deliverables: [
      "Profiling and tracing before any optimisation is proposed",
      "Ranked findings with measured impact, not a list of best practices",
      "Caching, query and connection-pool work against measured hot paths",
      "Dashboards and alerts that exist before the next incident",
    ],
    intent: [
      "API performance optimization",
      "database query optimization",
      "backend latency consultant",
    ],
    proof: "java-21-virtual-threads-in-production",
  },
  {
    slug: "end-to-end-delivery",
    title: "End-to-end feature delivery",
    summary:
      "Owning a feature from schema to interface, so nothing is lost across a handoff that never happens.",
    deliverables: [
      "Data model, service layer and UI delivered as one unit",
      "One person accountable across the whole path",
      "Tests at the boundaries that break when behaviour changes",
      "Documentation written as the work lands, not after",
    ],
    intent: [
      "full stack contractor",
      "end to end feature development",
      "React Node.js contractor",
    ],
  },
  {
    slug: "web-mobile-apps",
    title: "Web & mobile app development",
    summary:
      "React or Angular on the web, React Native on mobile, and the Node.js or Java API behind both.",
    deliverables: [
      "Web app in React or Angular, matched to what your team already runs",
      "React Native app sharing one API and one set of business rules with the web",
      "Payments, login and real-time features wired in end to end",
      "Release pipeline your team can run without me",
    ],
    intent: [
      "React Native developer",
      "Node.js React developer",
      "Node.js Angular developer",
      "NestJS developer",
    ],
  },
  {
    slug: "ai-integration",
    title: "AI integration for existing products",
    summary:
      "Adding LLM features to a product that already has users, where reliability matters more than the demo.",
    deliverables: [
      "Evaluation harness before any prompt ships to production",
      "Structured output with schema enforcement, not JSON parsing and hope",
      "Retrieval wired to your data with measured recall, not vibes",
      "Cost and latency budgets tracked per endpoint",
    ],
    intent: [
      "LLM integration consultant",
      "RAG implementation",
      "AI feature development",
    ],
    proof: "llm-evals-and-llm-as-judge",
  },
];

export interface EngagementModel {
  name: string;
  shape: string;
  fit: string;
}

export const ENGAGEMENTS: EngagementModel[] = [
  {
    name: "Scoped project",
    shape: "Fixed deliverable, agreed milestones, defined end.",
    fit: "A migration, an integration, or a feature with clear edges.",
  },
  {
    name: "Ongoing retainer",
    shape: "A set number of days per month, reserved in advance.",
    fit: "A team that needs senior depth on call without a full-time hire.",
  },
  {
    name: "Architecture review",
    shape: "A short, bounded engagement ending in a written assessment.",
    fit: "A decision that needs an outside read before you commit budget.",
  },
];

export interface Faq {
  q: string;
  a: string;
}

export const FAQS: Faq[] = [
  {
    q: "Do you work with clients outside India?",
    a: "Yes — most of my enterprise work has been for clients in other countries, delivered remotely. I am based in Noida, India (UTC+5:30), which gives a full working overlap with Europe and the Middle East and a morning overlap with US Eastern time.",
  },
  {
    q: "How much overlap do you have with US and European hours?",
    a: "UTC+5:30 overlaps the entire European working day and the first half of the US Eastern working day. For teams further west I keep a fixed block of late hours rather than asking anyone to guess when I am reachable.",
  },
  {
    q: "What does a typical engagement look like?",
    a: "It starts with a short call to establish whether the problem is the one you think it is. If it is a fit, I send a written scope with deliverables and milestones before any contract. Most work runs as either a scoped project or a monthly retainer.",
  },
  {
    q: "Can you work with our existing team?",
    a: "That is the usual arrangement. I work inside your repositories, your review process and your standards, and I write decision records so the reasoning stays with your team after the engagement ends.",
  },
  {
    q: "What stack do you work in?",
    a: "Java and Spring Boot for enterprise backends, Node.js and NestJS where the team is TypeScript-first, React and Angular on the web, React Native for mobile apps, PostgreSQL and Redis for data, and AWS for infrastructure. Seven years across telecom, fintech, govtech and edtech.",
  },
  {
    q: "Are you available for full-time roles as well?",
    a: "Yes. I am open to senior and lead full stack, backend and mobile roles: Java or Node.js, with Angular, React or React Native. Remote full-time or contract both work, and I can join within 30 days. My resume is at kishorek.dev/resume, with a PDF to download, and the same contact route works.",
  },
];

/**
 * Testimonials surfaced on /hire, by name, in display order.
 *
 * Curated for a buyer rather than a peer: recent backend work first, then
 * people who managed him or were senior to him, which is the endorsement a stranger evaluating a
 * contractor actually weighs. The full set still rotates on the home page.
 *
 * Deliberately NOT marked up as schema.org Review / AggregateRating. Google
 * discounts review markup that a site publishes about itself, and on a
 * personal site it risks reading as manipulative for no ranking gain. Rendered
 * as plain visible text, it is still read by humans and by the AI assistants
 * that increasingly do the shortlisting.
 */
export const FEATURED_TESTIMONIALS = [
  "Rishabh Gulati",
  "Piyali Saha",
  "Gautam Sharma",
  "Abhinav Dhingra",
] as const;
