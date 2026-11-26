# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

A mix, in this order of priority:

1. **Recruiters** hiring for Data & AI roles (Data/AI Engineer, Data Science, ML). They scan fast and need to see the profile, the proof and a way to reach out within seconds.
2. **Tech leads and engineering teams** evaluating depth: what was built, with which stack, and where the code or paper lives.
3. **Freelance clients** looking for someone to build AI, automation or custom web systems.

## Product Purpose

Personal portfolio of Joaquín Betes. It presents him as a **Data & AI Engineer**: someone who builds LLM assistants, RAG, n8n automations and data pipelines in production, backed by years of full-stack engineering (.NET, PHP, Angular, Node). Success: a visitor understands the profile in one viewport, finds relevant proof (projects, experience) and contacts him by email or LinkedIn.

## Positioning

Systems Analyst (UTN) with four years of Physics and an in-progress Data Science degree (UGR), who ships AI and automation work in industry (AI & Automation Analyst at Crowe since Oct 2026; AI agents, MCP and RAG at EFISAT before that) on top of a real backend career. Data & AI built by an engineer, not a notebook-only profile.

## Operating Context

- Static SPA on GitHub Pages (`baseHref` = repo subpath), Angular 19 standalone components + signals.
- Visitors arrive from LinkedIn, CVs and job applications; many on mobile.
- Content is typed data in `src/app/services/portfolio.service.ts`; UI strings in `src/app/i18n/ui.ts`.

## Capabilities and Constraints

- Bilingual ES/EN with live switching and persisted preference (keep).
- **Single theme** (the light/dark toggle is removed by decision, 2026-11-26).
- Sections: About, Experience, Skills, Projects (filters + detail modal), Education, Contact.
- Education status for the UGR Data Science degree stays as written: "2026 – Actualidad · En curso".

## Brand Commitments

- Name: Joaquín Betes. Headline role: **Data & AI Engineer**.
- Visual references supplied by the user (2026-11-26): pixel/grid identity in the manner of the Data Council brand (pixel display type, visible grids, bold color blocks, marquee bands, duotone portraits). Binding as a direction, adapted to his own field; not a copy of that brand.

## Evidence on Hand

- Profile photo: `src/assets/images/profile.jpg`.
- Project screenshots in `src/assets/images/` (inmobiliaria, tokens, comuni, paper, tattoo, academia, ventaentradas, tattood, portfolio).
- Real links: GitHub repos, CoNaIISI 2023 paper (Google Drive), demo video (YouTube), LinkedIn, email.
- Award: best student project, CoNaIISI 2023.
- EFISAT and Crowe work has no screenshots (confidential); do not fabricate their UI, metrics or clients.
- No testimonials, no client logos, no quantified business metrics: do not invent them.

## Product Principles

- Proof over claims: every statement links to a project, repo, paper or role.
- Data & AI first, engineering depth right behind it.
- Scannable in seconds for recruiters, deep on demand for technical readers.
- Reachable: contact is never more than one action away.

## Accessibility & Inclusion

WCAG 2.2 AA: text contrast, visible focus, full keyboard use (modal, filters, menu), `prefers-reduced-motion` respected, correct `lang` per language.
