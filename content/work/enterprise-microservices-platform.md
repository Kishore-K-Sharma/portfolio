---
title: "Enterprise Microservices Platform · Pan-India 4G rollout"
company: "Tata Consultancy Services"
role: "Systems Engineer"
startDate: "2023-05"
endDate: "2026-04"
updated: "2026-12-01"
domain: "telecom"
summary: "Built Java 17 and Spring Boot 3 microservices supporting a Pan-India 4G rollout across 35+ enterprise systems, with Kafka for asynchronous messaging. Improved API response time and throughput by up to 30% and led a team of up to 10 developers."
outcomes:
  - { label: "Enterprise systems integrated", value: "35+" }
  - { label: "API response time & throughput", value: "Up to 30% better" }
  - { label: "Team led", value: "Up to 10 devs" }
  - { label: "Service domains owned", value: "5" }
stack:
  - "Java 17"
  - "Spring Boot 3"
  - "Spring Cloud"
  - "Spring Security"
  - "Apache Kafka"
  - "Hibernate/JPA"
  - "Angular 14+"
  - "TypeScript"
  - "PostgreSQL"
  - "MySQL"
  - "MongoDB"
  - "Redis"
  - "AWS"
  - "Docker"
  - "Kubernetes"
  - "Grafana"
  - "ELK"
  - "SonarQube"
---

## The mandate

A Pan-India 4G rollout is a logistics problem before it is a software problem. Every site needs equipment ordered, shipped, validated and tracked, and every one of those steps belongs to a different enterprise system. The platform's job was to connect 35+ of them so the rollout could move without people copying data between screens.

That shapes the engineering constraints:

- **Many integrations, each with its own failure modes.** One slow downstream system cannot be allowed to stall the rest.
- **Shared foundations.** With many services and many developers, common concerns had to be solved once, not re-solved per service.
- **Quality enforced by the pipeline.** At this scale, code review alone does not catch everything; the build has to.

## The architecture

The platform is a set of Java 17 and Spring Boot 3 microservices, with Spring Cloud for the service plumbing and Spring Security at the edges. Services that don't need an immediate answer talk to each other through **Apache Kafka**, so a slow consumer delays its own work instead of blocking the producer.

I owned the services for five parts of the rollout:

- **Logistics** — moving equipment to sites
- **Vendor workflows** — the steps vendors complete and hand back
- **Site validation** — checking a site is ready before work proceeds
- **Purchase orders** — the commercial side of each order
- **Inventory tracking** — what is where, and what is committed

On the front end, I built Angular and TypeScript single-page apps with reusable components for the teams operating these workflows.

## What I shipped

- **Microservices for a 35+ system rollout** — Java 17, Spring Boot 3 and Kafka-based asynchronous messaging between services
- **Up to 30% better API response time and throughput** — through query tuning and API-level optimization on the paths the rollout depended on
- **Shared core libraries and central dependency management** — used across all services, so every service starts from the same tested foundations and the same dependency versions
- **Workflow automation** — internal workflows automated to cut manual effort
- **Faster Angular apps** — change detection tuning, code splitting and smaller bundles to improve load times
- **Observability** — structured logging plus Grafana and ELK dashboards
- **Quality gates in CI/CD** — JUnit 5 and Mockito test suites behind SonarQube quality gates, with OWASP ZAP security scans in the pipeline; GitHub Copilot and Cursor used for test scaffolding
- **Team leadership** — led a cross-functional team of up to 10 developers through sprint planning, task allocation, code reviews and mentoring

Before this, from June to December 2023, I maintained the microservices behind internal network planning portals (Network Planning Spectrum Lease), working across both the frontend and the backend.

## What I learned

**Shared libraries are a product, not a folder.** A core library used by every service only helps if teams trust it enough to upgrade. Central dependency management is what makes that possible: one place decides the versions, and every service moves together instead of drifting apart.

**Asynchronous by default where the business allows it.** Not every call between services needs an answer right away. Moving those calls onto Kafka keeps one slow system from becoming everyone's problem.

**Let the pipeline say no.** Quality gates, coverage checks and security scans turn standards into something the build enforces, which frees code review to focus on design instead of catching the basics.
