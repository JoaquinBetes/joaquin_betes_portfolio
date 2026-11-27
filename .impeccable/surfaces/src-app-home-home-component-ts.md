---
version: 1
slug: "src-app-home-home-component-ts"
primary_target: "src/app/home/home.component.ts"
related_targets: []
---

# Surface brief: portfolio home (single page)

Scope: the whole single-page portfolio (header, hero, about, experience, projects, skills, education, contact, footer, project detail dialog). Mode: Experience.

Audience: recruiters for Data & AI roles first, then tech leads, then freelance clients. Job: understand the profile in one viewport, find proof, contact. Primary action: email / LinkedIn contact; secondary: browse projects.

Constraints: Angular 19 static SPA on GitHub Pages, bilingual ES/EN, single theme, WCAG 2.2 AA, reduced motion respected. No invented metrics, clients or EFISAT screenshots.

## Direction contract

THESIS: The pixel grid is data, not decoration: every filled cell on the page is a true fact of Joaquín's career. Refuses the developer-portfolio default of a name-left/photo-right hero over a row of equal project cards.

OWN-WORLD: Manila #FFFCEE ground ruled by petrol-blue #152A32 hairline grids; whole regions owned by flat fields of green #00D47F, lilac #C9B5FF and cream #FFF0B5; bright green #91FF00 only for the live element (primary action, the "now" marker). Square corners, cells with shared borders, pixel display type monumental, Geist body, Geist Mono for values and years. Portraits and screenshots as green/blue duotone. Pixel-art monogram built from cells.

STORY: Visitor sees "Data & AI Engineer" and a heatmap of 2013–2026 proving the path (Physics → Systems Analyst → full-stack freelance → .NET & AI at EFISAT → Data Science); scans projects and roles as grid rows; writes an email.

FIRST VIEWPORT: Lilac marquee strip (pausable) on top; petrol nav bar; green field hero: name in pixel type across ~8 of 12 columns, role line and one-sentence tagline, two actions (bright green "Escribime", outline "Ver proyectos"); duotone portrait tile in the top-right cell; bottom third: the petrol trajectory matrix (rows = tracks, columns = years, mono labels, leader-line annotation on CoNaIISI 2023, "ahora" marker on 2026).

FORM: Trajectory heatmap, candidate 6 of the ordered grounded list; seed:d813a661712d57c1. Raises kept: mono annotations with leader lines (tensegrity); one monumental display voice (alphabet storm); the time row never wraps and always shows "now" (step row); portrait and headline answer across a grid seam (Brodovitch); selected project grows and lights while others recede (console).

Signature interaction: on load the matrix writes itself year by year once (a sweep ending on the "now" column); hovering or focusing a track row highlights its cells and annotation. Motion grammar: stepped (steps()) transitions that read as pixels, short, ease-out; reduced motion shows the final state.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
