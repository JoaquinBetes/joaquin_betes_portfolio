---
version: 1
slug: "src-app-home-home-component-ts"
primary_target: "src/app/home/home.component.ts"
related_targets: []
---

# Surface brief: portfolio home (single page)

Scope: the whole single-page portfolio (header, hero, about, experience, projects, skills, education, contact, footer, project detail dialog, assistant launcher). Mode: Experience.

Audience: recruiters for Data & AI roles first, then tech leads, then freelance clients. Job: understand the profile in one viewport, find proof, contact. Primary action: email / LinkedIn contact; secondary: browse projects.

Constraints: Angular 19 static SPA on GitHub Pages, bilingual ES/EN, single theme, WCAG 2.2 AA, reduced motion respected. No invented metrics, clients or EFISAT screenshots.

Revision 2026-12-02: the owner found the first build childish (saturated green hero, marquee, arcade-title proportions, chunky pressed buttons, checkerboard monogram, mascot). Same palette, pixel face and grid; adult composition.

## Direction contract

THESIS: The pixel grid is data, not decoration: every filled cell is a true fact of Joaquín's career. Refuses the toy rendition of a pixel world (candy fields, marquee, mascot, pressed-plastic buttons) for a data console that reads like an engineer's instrument.

OWN-WORLD: Petrol ink #152A32 owns the opening and the close; manila #FFFCEE, lilac and cream own the middle sections, each ruled by a faint 48px hairline lattice. Green #00D47F is data and the role line, never a page-wide field in the hero; lilac marks study; bright green #91FF00 only for the live element (primary action, the "now" column). Square corners, shared 1px/1.5px rules, flat buttons with no offset base. Pixel display type for the name and section titles only; Host Grotesk for prose and role; Martian Mono for labels, years and values.

STORY: Visitor reads "Joaquín Betes — Data & AI Engineer" on the ink console, sees the 2013–2026 matrix write itself, scans projects and roles as grid rows, and closes on a contact ledger where email is one click or one copy.

FIRST VIEWPORT: No marquee: ink nav sits directly on the ink hero. Left 8 of 12 columns: name in pixel type (paper, ≤5.25rem), role in Host Grotesk (green), one-sentence tagline, flat lime "Escribime" plus outline "Ver proyectos". Right 4 columns: colour portrait in a hairline frame with the location row beneath. Bottom: the trajectory matrix across all 12 columns on the same ink, separated by a hairline, "now" column outlined in bright green. Nav controls are 1px hairlines at 44px; the nav "Escribime" is the hero's lime mailto action one size smaller (one action, one look). The assistant launcher is a small translucent ink control in the bottom-right corner with a lime status square that blinks and sends out a ring twice each time it arrives (4.8s, under the 5s limit), then stays lit; the ring keeps going under hover or keyboard focus (off under reduced motion), and a right arrow, no mascot anywhere: inside the chat a 3x3 pixel status signal on ink stands in for it (rest held lit, typing, search scan, reply wave, check, X) and is the panel's only moving part: the header square is still and the "searching" bubble is a plain label, and the side rail is ink with hairlines and names no vendors; it stays tucked while the hero reaches that corner and rises in once the hero clears it. Phones: copy, then the portrait row, then the matrix; the year axis shows every other year counted back from HOY.

FORM: Trajectory heatmap, candidate 6 of the ordered grounded list; seed:d813a661712d57c1. Projects filter is one joined bar of shared hairlines (one row at 1366+, a scroll strip on phones). Education status is a data marker, not a box: a square before the word, filled for in progress and finished, hollow for incomplete. Contact becomes a ledger: label / value / action rows sharing hairlines, email with copy-to-clipboard (icon-only under 560px), every value in Martian Mono, one lime action.

Signature interaction: on load the matrix writes itself year by year once (cells fill left to right, ending on the "now" column); the portrait scans in once. The hero copy enters once: each word of the name rises out of a mask fixed at its line (700ms, --m-ease-enter), the role 80ms behind, then tagline and buttons fade up 12px 60ms apart; under 1.1s, backwards fill only, so nothing stays clipped. Cards unroll only when a filter or "show all" brings them in, never on load or scroll; a tab switch settles the new panel; chat messages settle in 6px. Dialogs take focus on themselves (no ring on close at a pointer open). Motion grammar: stepped timing only for one-time entrances; everything that answers the pointer is immediate and smooth (buttons step up 1px in 150ms, out 120ms, press 1px down and .985 in 90ms); reduced motion shows the final state.

Interaction layer (revision 2026-12-02, fluid pass): the nav is a material, ink at 92% over a 16px blur, solid when the menu is open or under reduced transparency. The phone menu unrolls down from the bar and rolls back up (clip transitions, interruptible), rows settling 35ms apart, the active section in green, and a foot with the lime "Escribime" and LinkedIn/GitHub; the toggle's three bars fold into an X. On phones (640px and under) both dialogs are bottom sheets: in and out along the bottom edge, a sliver of page above, the header (project) or dark bar (assistant) is the handle with a grip; the sheet tracks the finger 1:1 past a 6px slop, gives a little and holds when pulled up, and on release projects the flick (0.998 deceleration) to settle back or leave, a new grab catching it mid-flight. The project dialog pages through the filtered list without closing (foot pager with the neighbours' titles and a "03 / 14" readout, arrow keys too); the next project arrives from the side it was asked for, 18px, and the change is announced. On a phone the launcher steps aside while the page scrolls down and comes back on the way up or after 900ms. Hover exists only where hover does (fine pointers); touch answers on press instead (cards, rows, menu, close buttons), and the tap flash is off. Skills cells are records, a cream tint under the pointer; a row's unused slots stay ruled. Phones show three highlights per role, the rest behind a "Ver más logros +N" toggle. Reduced motion: every arrival that travels becomes a 200ms fade, from global keyframes (Angular leaves keyframe names inside @media unscoped, so component @media blocks name global ones).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
