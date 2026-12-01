---
title: "College Automation Platform · Admissions & operations"
company: "S.S. Technologies"
role: "Software Developer"
startDate: "2019-08"
endDate: "2020-03"
domain: "govtech"
summary: "Built a college automation system for admissions and fee management in PHP (Symfony), Angular and MySQL, plus an Android app for parents with location tracking and activity monitoring. Took it from requirements gathering through testing and production rollout."
updated: "2026-12-01"
outcomes:
  - { label: "Scope", value: "Admissions + fees" }
  - { label: "Apps shipped", value: "Web + Android" }
  - { label: "Delivery", value: "Requirements → production" }
stack:
  - "PHP"
  - "Symfony"
  - "Angular"
  - "JavaScript (ES6)"
  - "MySQL"
  - "REST APIs"
---

## The mandate

The college's admissions and fee-management process was paper-heavy: forms collected at counters, ledgers maintained by hand, end-of-day reconciliations that frequently disagreed. The admin team was capable but spent most of their week on coordination instead of decisions. The brief: build a platform that automated the routine and left the team to handle the actual work.

This was my first end-to-end engagement on a real production system. The constraints were tight (small team, short timeline) but the upside was clear: every workflow we automated was a workflow the team never had to do manually again.

## The architecture decision

We picked the stack pragmatically: PHP (Symfony) and MySQL for the backend (the team that would maintain it post-handover already knew them), and Angular for the screens (Angular's data-binding made fast iteration on internal tools cheap).

The biggest decision was the data model. We resisted the urge to mirror the existing paper forms one-to-one. Instead, we modeled the *workflows*: an application has states, transitions, audit trails, attachments, fee events. Once the model was clean, the UI was almost mechanical to build. Where the team had previously needed to track an application across three ledgers and a folder of forms, they now had a single timeline view per applicant.

The parental-monitoring Android app was a separate but related product: location tracking and activity monitoring for parents, backed by REST APIs.

## What I shipped

- **Admissions workflow engine** — application intake, eligibility checks, document verification, seat assignment, fee posting; all transitioning through an explicit state model with full audit trail
- **Fee management** — receipt generation, discount/scholarship handling, instalment tracking, end-of-day reconciliation reports
- **Admin dashboard** — Angular SPA for the ops team; real-time view across all active applications
- **Parental monitoring Android app** — location tracking and activity monitoring
- **End-to-end delivery** — requirements gathering with stakeholders, testing, and production rollout

## What I learned

**Internal tools deserve the same care as customer-facing products.** It's tempting to ship admin dashboards that "work" but feel like Excel-with-extra-steps. The team using them every day notices. We invested in a clean Angular admin UI — searchable tables, bulk actions, keyboard shortcuts for the ops manager who lived in it for hours a day — and it paid back in adoption. The system was used because people *liked* using it.

**An audit trail is a feature, not a chore.** Every state transition wrote a row to an `events` table with actor, timestamp, before/after fields, and a reason. When disputes came up — "did this fee waiver actually get approved?" — the answer was three clicks away instead of three meetings. This pattern is something I've carried into every system since.

**Pragmatism over fashion when the team has to maintain it.** PHP is not the cool choice in 2026, but the team that took over after my engagement could read it, modify it, ship hotfixes. That mattered more than my preferences. Picking the stack the *future* team can own is one of the most underrated calls in software.

## What's next

This engagement is now six years behind me, but the patterns I built here — explicit state machines, audit trails as a first-class feature, internal tools as real products — became foundational. They're in every platform I've built since.
