---
name: Joaquín Betes Portfolio
description: Data & AI Engineer portfolio set on a ruled pixel grid where every filled cell is a true fact.
colors:
  ink: "#152a32"
  ink-soft: "#3e545c"
  paper: "#fffcee"
  cream: "#fff0b5"
  lilac: "#c9b5ff"
  green: "#00d47f"
  lime: "#91ff00"
typography:
  display:
    fontFamily: "Pixelify Sans, Martian Mono, ui-monospace, monospace"
    fontSize: "clamp(2.9rem, 7.4vw, 6rem)"
    fontWeight: 600
    lineHeight: 0.9
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "Pixelify Sans, Martian Mono, ui-monospace, monospace"
    fontSize: "clamp(2.25rem, 4.8vw, 3.75rem)"
    fontWeight: 500
    lineHeight: 0.95
    letterSpacing: "0em"
  title:
    fontFamily: "Host Grotesk, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "clamp(1.15rem, 1.6vw, 1.35rem)"
    fontWeight: 650
    lineHeight: 1.25
  body:
    fontFamily: "Host Grotesk, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.6
  body-small:
    fontFamily: "Host Grotesk, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Martian Mono, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "0.6875rem"
    fontWeight: 500
    letterSpacing: "0.06em"
    fontFeature: "\"tnum\""
  figure:
    fontFamily: "Martian Mono, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontWeight: 600
    letterSpacing: "-0.02em"
    fontFeature: "\"tnum\""
rounded:
  none: "0px"
spacing:
  cell: "48px"
  gutter: "clamp(1.25rem, 4vw, 3.5rem)"
  section-y: "clamp(4.5rem, 9vw, 7.5rem)"
  nav-h: "64px"
  wrap: "1320px"
components:
  button-primary:
    backgroundColor: "{colors.lime}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 24px"
    height: "52px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0 24px"
    height: "52px"
  button-ghost-hover:
    backgroundColor: "{colors.paper}"
  button-paper:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0 24px"
    height: "52px"
  button-sm:
    rounded: "{rounded.none}"
    padding: "0 16px"
    height: "44px"
  chip:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "4px 10px"
    height: "32px"
  nav-bar:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    height: "{spacing.nav-h}"
  project-card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "20px 22px 18px"
  project-card-hover:
    backgroundColor: "{colors.cream}"
  ticker:
    backgroundColor: "{colors.lilac}"
    textColor: "{colors.ink}"
    height: "44px"
---

# Design System: Joaquín Betes Portfolio

## Overview

**Creative North Star: "The Ledger Grid"**

The page is a sheet of manila graph paper ruled in petrol hairlines, and the grid is the data. Whole regions are owned by flat fields of colour (green, lilac, cream, ink); inside them, content sits in cells that share their borders, so a section head, a role, a project card or a year in the trajectory matrix all read as entries in the same ledger. A cell is only filled when it records something true: a year studied, a role held, a tool actually used. Nothing is filled for decoration.

The voice is a monumental pixel display face for names and section titles, a warm grotesk for reading, and a mono for every number, period and label. Depth is almost absent: surfaces are flat, corners are square, and the only lift in the system is the ink base under things you can press. Motion is short and stepped, like pixels switching on; the hero arrives once and the trajectory matrix writes itself year by year, then the page holds still.

There is one light theme on purpose, and the page speaks Spanish and English with equal standing (a two-cell ES/EN switch in the nav). Imagery is printed as duotone: grayscale photographs multiplied over a colour field with ink lifting the shadows.

**Key Characteristics:**
- Manila ground with a 48px petrol hairline lattice; regions are flat colour fields, never gradients.
- Square corners everywhere (0px); cells share 1.5px ink borders instead of floating with gaps.
- Pixel display type for names and titles only; numerals and periods always in Martian Mono.
- Square buttons standing on a 6px ink base that presses down on hover and click.
- Duotone imagery (green by default, lilac and cream by context).
- Stepped (`steps()`) motion; no scroll-triggered reveals; reduced motion shows the final state.
- Single light theme, bilingual ES/EN.

## Colors

A flat, saturated print palette: one petrol ink for line and type, a warm manila paper, and three field colours that own whole regions, with an electric lime held back for the live element.

### Primary
- **Petrol Ink** (#152a32): all type on light fields, every border and hairline, the nav bar, the experience and contact fields, the trajectory matrix panel, button bases and focus outlines.

### Secondary
- **Signal Green** (#00d47f): the hero field, the "work" kind in the matrix, duotone light for professional work and the portrait, active nav underline and label, accent text on ink (role period, contact email, matrix title).
- **Lilac** (#c9b5ff): the top ticker strip, the skills field, the "study" kind in the matrix, duotone and modal header for freelance work, company names on ink.
- **Cream** (#fff0b5): the education field, hover fill for project cards, modal header and footer for academic work, informational notes.

### Tertiary
- **Live Lime** (#91ff00): the live element only. Primary action buttons, the "now" column outline and "HOY/NOW" year, the "award" kind in the matrix, matrix annotations and leader lines, text selection, the outer focus halo.

### Neutral
- **Manila Paper** (#fffcee): page ground, card and chip surfaces, ghost-button hover fill, type on ink.
- **Soft Ink** (#3e545c): secondary text (roles, metadata, modal subheads) on paper and cream only.
- **Hairline** (`rgba(21, 42, 50, 0.14)`, 0.12 in the hero, 0.16 on lilac): the ruled lattice and light dividers.
- **Hairline on Ink** (`rgba(0, 212, 127, 0.32)`): the lattice and internal dividers on ink fields.

### Named Rules
**The Flat Field Rule.** A section owns exactly one field colour (paper, green, lilac, cream or ink) as a solid fill with the hairline lattice over it. No gradients, no tints between fields, no second field colour as a decorative patch inside a section.

**The Live Lime Rule.** Lime marks what is live or actionable now: the primary action, the "now" column, the award cell, focus. It never fills a region or carries body text.

**The Soft Ink Ground Rule.** Soft Ink appears only on paper or cream. On green and lilac, secondary text is full Petrol Ink; on ink fields it is paper at reduced opacity (0.72 to 0.9).

## Typography

**Display Font:** Pixelify Sans (with Martian Mono, ui-monospace)
**Body Font:** Host Grotesk (with system-ui, Segoe UI, Roboto)
**Label/Mono Font:** Martian Mono (with ui-monospace, SFMono-Regular, Menlo)

**Character:** A chunky pixel face does the shouting in uppercase, a calm humanist grotesk carries every sentence, and a wide technical mono turns every year, count and label into a data reading. All three are self-hosted woff2 with latin and latin-ext subsets.

### Hierarchy
- **Display** (600, clamp(2.9rem, 7.4vw, 6rem), 0.9): the hero name only, uppercase.
- **Headline** (500, clamp(2.25rem, 4.8vw, 3.75rem), 0.95): section titles inside the section head, uppercase. The contact title and modal title use the same face at their own clamps (up to 5rem and 2.3rem).
- **Role line** (Pixelify 500, clamp(1.5rem, 3vw, 2.4rem)): the hero role, set green on an ink block.
- **Title** (Host Grotesk 650, clamp(1.15rem, 1.6vw, 1.35rem), 1.25): project card titles; role titles in experience at 600 and up to 1.5rem.
- **Body** (Host Grotesk 400, 1.0625rem, 1.6): reading text; leads at clamp(1.0625rem, 1.4vw, 1.25rem); measures held to 46 to 64ch.
- **Body small** (0.9375rem, 1.55): card summaries (clamped to three lines), highlight lists, notes.
- **Label** (Martian Mono 500, 0.6875rem, 0.06em, uppercase): metadata, legends, sub-headings in the modal and skills rows, nav links (0.75rem) and buttons (0.8125rem, 600).
- **Figure** (Martian Mono 600, -0.02em, tabular numerals): years, periods and counts at whatever size the context sets.

### Named Rules
**The Mono Numerals Rule.** Every numeral, year, period and count is set in Martian Mono with tabular figures. Numbers are never set in the pixel face.

**The Six-Rem Ceiling.** Display type tops out at 6rem. Monumental comes from the pixel face and uppercase, not from ever-larger sizes.

**The No Kicker Rule.** A heading stands alone. No eyebrow or kicker label sits above a section or hero heading; context goes into the lead cell beside it.

## Layout

A centred wrap of 1320px plus a fluid gutter (clamp(1.25rem, 4vw, 3.5rem)) on a 12-column grid. Sections breathe at clamp(4.5rem, 9vw, 7.5rem) of block padding. The ruled lattice repeats every 48px (the cell) behind every section.

Every section opens with a **section head**: a bordered two-cell strip, heading cell (5fr) beside lead cell (7fr), sharing one 1.5px rule; below 760px the cells stack and the shared rule turns horizontal. Lists of entries (roles, skills rows, project cards) are built as cells with shared borders rather than separated cards.

The hero is a 12-column grid: copy across columns 1 to 9, portrait tile in 10 to 12 (9/13 below 1080px), and the trajectory matrix spanning the full width beneath. Below 760px the portrait becomes a compact 112px tile beside its caption. The matrix keeps every year on one row at every width (short year labels on narrow screens); the time row never wraps.

The nav is sticky at 64px; anchor targets are offset by the nav height plus 8px. Breakpoints observed: 1080px, 860px, 760px, 640px, 560px. The page must not scroll horizontally at 320px wide.

### Named Rules
**The Shared Border Rule.** Adjacent cells share one border (1.5px ink, or 1px hairline inside a cell). Don't separate cells with gaps and doubled outlines.

## Elevation & Depth

The system is flat. Depth is carried by field colour, borders and the ink panel, not by shadow. The single exception is the press base: a hard, zero-blur ink edge directly beneath pressable objects (and the dialog, which sits on the same base) that reads as the thickness of a key, never as a floating shadow.

### Shadow Vocabulary
- **Press base** (`box-shadow: 0 6px 0 var(--ink)`): standard buttons. Drops to 4px on hover and 0 on press while the button travels down by the same amount.
- **Press base small** (`box-shadow: 0 4px 0 var(--ink)`): small buttons (44px).
- **Dialog base** (`box-shadow: 0 10px 0 var(--ink)`): the project dialog.
- **Focus halo** (`outline: 3px solid var(--ink); outline-offset: 3px; box-shadow: 0 0 0 6px var(--lime)`): the global focus-visible ring; outline turns paper on ink fields.

### Named Rules
**The Straight-Down Rule.** The base is always vertical (0 x-offset, 0 blur) and always ink (paper for ghost buttons on ink). No diagonal offsets, no soft or coloured shadows.

## Shapes

Square-cornered throughout (0px radius): buttons, chips, cards, dialog, portrait, matrix, toggles. Borders do the shaping: 1.5px ink for cell structure, 2px for buttons and the dialog, 1px for chips and icon strips. Bullets are 8px solid squares. The monogram and other pixel art are hand-authored bitmaps rendered as crisp SVG squares in `currentColor`. The contact mark is a 48px checkerboard of green and ink cells (24px on narrow screens).

## Components

### Buttons
Square blocks standing on an ink base; they feel like keys.
- **Shape:** square (0px), 2px ink border, 52px tall (44px small), uppercase mono label at 0.8125rem/600 with 0.04em tracking, optional leading icon at 1rem.
- **Primary:** Live Lime fill, ink label; the main action ("Escribime / Email me").
- **Ghost:** transparent fill, ink label; fills paper on hover. On ink fields the label, border and base turn paper and the hover fills paper with ink text.
- **Paper:** paper fill for secondary actions on coloured fields.
- **Hover / Active:** steps down 2px (base 6 to 4px) on hover and 6px (base to 0) on press, with `steps(2, end)` over 160ms.

### Chips
- **Style:** a ruled cell: paper fill, 1px ink border, 32px tall (28px small), mono 0.75rem, real brand icon at 16px (Bootstrap Icons fallback).
- **Use:** technologies in roles, skills, cards and the dialog; wrapped in a flex list with 0.4rem gaps. Chips are labels, not filters; they have no selected state.

### Cards / Containers
- **Corner Style:** square.
- **Background:** paper; cream on hover or focus-within.
- **Shadow Strategy:** none (see Elevation).
- **Border:** right and bottom 1.5px ink, so the grid of cards shares borders like a table.
- **Internal Padding:** 1.25rem 1.35rem 1.1rem.
- **Cover:** 16:9 duotone, coloured by context (work green, freelance lilac, academic cream). On hover the photo returns to full colour and scales 1.03. Covers without a screenshot show the real stack as a 3-column grid of ruled cells (icon plus name); empty trailing cells carry the fine 12px lattice, never a decorative fill.
- **Neighbours:** hovering one card desaturates the others (`grayscale(1) contrast(0.92)`), so the selected card lights while the rest recede.
- **Focus:** the whole card is one stretched button; focus draws an inset ink outline with a lime halo.

### Navigation
- **Ticker:** a 44px lilac strip above the nav, pixel-type stack names separated by 8px ink squares, 38s linear loop, with a 44px pause toggle; frozen and toggle hidden under reduced motion.
- **Nav bar:** sticky ink bar, 64px. Pixel monogram in green plus the name in pixel type at left; uppercase mono links (0.75rem) with a 4px green underline that grows in `steps(4, end)`; the active link turns green. A two-cell ES/EN switch (paper on ink, pressed state filled paper) and a small primary button close the row.
- **Mobile:** a 44px menu toggle opens a full-height ink panel with the lattice, links set in pixel type at 2rem in 72px rows divided by hairlines.

### Trajectory Matrix (signature)
An ink panel spanning the hero: rows are tracks (study, work, award), columns are years 2013 to the present, labels in mono. Filled cells use the kind colour (lilac study, green work, lime award); empty cells are paper at 7% opacity. On load the cells switch on year by year (`steps(3, end)`, 70ms per column), annotations with lime leader lines appear after, and a lime outline marks the "now" column, blinking twice. Hover on a row expands its cells to the full cell.

### Section Head
The bordered heading cell plus lead cell that opens every content section (see Layout). Its border is `currentColor`, so it follows the field it sits on.

### Project Dialog
A native dialog, max 820px, paper with a 2px ink border and the dialog base. It opens with a top-to-bottom clip reveal in `steps(4, end)` over 260ms over a 72% ink backdrop. Sticky header in the project's context colour with the pixel title and a 44px square close button; cream footer holding the actions.

## Do's and Don'ts

### Do:
- **Do** fill a cell only when it records a true fact (a year, a role, a tool actually used).
- **Do** give each section one flat field colour with the 48px hairline lattice over it.
- **Do** set every numeral, year and period in Martian Mono with tabular figures.
- **Do** use Soft Ink (#3e545c) for secondary text only on paper and cream; use full ink on green and lilac.
- **Do** use stepped motion (`steps()`) for state changes, keep it short (160 to 280ms), and let reduced motion show the final state.
- **Do** let the hero enter once on load and the matrix write itself once; after that the page holds still.
- **Do** keep every tap target at least 44px and meet WCAG 2.2 AA contrast and focus visibility.
- **Do** ship every string in both Spanish and English.
- **Do** keep the page free of horizontal scroll down to 320px wide.

### Don't:
- **Don't** add a dark theme or theme toggle; the system is a single light theme.
- **Don't** place a kicker or eyebrow label above a heading.
- **Don't** set numbers in the pixel face, or display type above 6rem.
- **Don't** fade or slide content in on scroll.
- **Don't** fill a project cover without a screenshot with decoration; show the real stack as ruled cells.
- **Don't** round corners, use gradients, or add soft, blurred or diagonal shadows.
- **Don't** use lime as a field or for body text.
