# TalentTap — Product & UX Design Document

> **Research disclaimer:** No formal user research, recruiter interviews, or usability tests have been conducted yet. Every workflow, hierarchy choice, and trade-off below is grounded in recruiter-workflow first principles and desk heuristics, not empirical findings. Section 6 outlines what should be tested with real recruiters first.

---

## 1. Target users & core problems

TalentTap is designed for **in-house recruiters and talent partners** hiring through **TimeTappers** (where candidates arrive from job referrals, small-group live sessions, profile reviews, and direct/LinkedIn channels).

### Problems solved
1. **Context loss during screening:** Switching between a table and full-page candidate profiles breaks scroll position and slows high-volume triage. TalentTap keeps recruiters inside a single workspace where clicking any row opens a contextual detail drawer while preserving table scroll position and URL state.
2. **Opaque career history at table density:** Numeric "years of experience" hides whether a candidate spent 4 years at one company or completed five 8-month contract roles. Reading raw resumes for every applicant is slow, yet simplistic labels like "job hopper" are unfair and biased.
3. **Accidental destructive decisions:** Misclicking *Reject* or *Schedule* in dense ATS tables causes costly mistakes or premature candidate emails.
4. **Cross-opening blind spots & privacy exposure:** Recruiters frequently screen-share during hiring-manager syncs (exposing sensitive CTC/phone numbers) and miss when the same candidate applies to two open roles.

---

## 2. Primary flows

1. **Direct-to-work screening:** The app opens straight on `/applicants` for the active opening (no marketing hero or fake login). Pipeline tabs (`All`, `New`, `Shortlisted`, `On hold`, `Scheduled`, `Rejected`) show live computed counts and act as a tactile segmented filter.
2. **Narrow & scan:** Search (`/`), multi-facet filters (Location, Source, Experience range, Max notice period), sorting, saved views, density toggle, and removable active-filter chips stay synced in the URL so filtered slices are bookmarkable and shareable.
3. **Inspect without losing place:** Clicking a row opens the Candidate Drawer (slide-over right panel on desktop; draggable bottom sheet on mobile) with Previous/Next stepping (`J/K`), autosaving notes (`Saving…` → `Saved` or clear error + `Retry`), full CTC/hike/notice breakdown, skills, work history, and activity log.
4. **Decide with guardrails & undo:**
   - **Shortlist** executes in one click with a 7-second `Undo` toast.
   - **Hold** accepts an optional follow-up date and note.
   - **Reject** requires an objective rejection reason (including bulk reject confirmation).
   - **Schedule** opens a structured dialog (IST default, live interviewer overlap clash detection, candidate message preview, and an explicit *"No invite is sent"* notice) and only updates status to `Scheduled` after saving.
5. **Secondary power flows:** Lazy-loaded **Pipeline Board** (pointer drag + keyboard `Move` menu triggering the same validation dialogs), **Compare** (2–3 candidates side by side with shared skill highlights), **Insights** (live funnel, sources, and time-in-stage charts), **CSV Import/Export** (mapping + validation + formula-injection safety), and **Command Palette (`⌘K`)**.

---

## 3. Visual system & material hierarchy

TalentTap pairs a calm white-and-blue palette (`#F5F7FA` canvas, `#FFFFFF` surface, `#0F1B2D` ink, `#526079` secondary, `#1D4ED8` primary, `#D9E0EA` border) with a strict **three-layer material architecture**:

- **Layer 1 — Solid content surfaces:** Tables, candidate drawers, cards, charts, and forms sit on opaque `#FFFFFF` surfaces with crisp borders. Glass is intentionally forbidden here to maximize reading speed and WCAG AA contrast.
- **Layer 2 — Liquid glass chrome:** Sidebar, top toolbar, floating bulk bar, menus, command palette, drawer header, and mobile bottom bar use frosted `backdrop-filter: blur(18px) saturate(180%)` with a thin luminous top rim and subtle SVG refraction enhancement. Glass is never stacked on glass and never repeated per table row.
- **Layer 3 — Tactile controls:** Pipeline segmented tabs, density switches, and toolbar buttons use light neumorphic depth (paired outer/inner highlights + pressed inset state) **always anchored by an explicit 1px border, visible label, and high-contrast focus ring** so no control depends on shadow alone.

### Signature element: Career Timeline
Each candidate's work history renders as a proportional horizontal timeline bar (one segment per role sized by duration, current role highlighted in primary blue) in the table's `Tenure` column and expanded in the drawer and Compare view. Hovering, focusing, or tapping any segment reveals company, role, dates, and duration; a full text equivalent is exposed to screen readers. This lets recruiters read stability, growth, and contract transitions in one glance using neutral, factual language.

---

## 4. Key design decisions & trade-offs

| Decision | Choice made | Trade-off accepted |
| --- | --- | --- |
| **Table column density vs. 10 required fields** | Tightened column widths and pinned Checkbox + Name sticky-left; kept `Status` and `Actions` cleanly readable without a sticky-right overlay strip. | On narrower `1024px` viewports, recruiters scroll horizontally to reach `Status`/`Actions` (mitigated by row click → drawer decisions, context menu, and `S/H/I/R` shortcuts). |
| **View Transition placement** | Applied React 19.3 `<ViewTransition>` inside the drawer body for candidate-to-candidate transitions rather than wrapping the entire table. | During our pre-extras screenshot review, wrapping the table lifted its snapshot into the browser top layer above the modal drawer for 180ms. Moving it inside the drawer eliminated stacking glitches completely. |
| **CountUp initial hydration** | Snaps immediately to real counts on first load; springs only when counts change from user actions. | Less "showy" on page load, but honors the rule that motion responds only to user actions and prevents misleading mid-animation totals. |
| **Toast positioning with modal drawer** | Positioned toasts `bottom-center` with `pointer-events-auto` and drawer `onInteractOutside` exemption for `[data-sonner-toaster]`. | Slightly closer to the table footer than `bottom-right`, but ensures `Undo` stays clickable while the right-hand drawer is open. |
| **Mobile interaction parity** | Phones (`<768px`) render solid swipeable cards (swipe right → Shortlist, left → Hold) **plus** four always-visible action buttons and a draggable bottom sheet. | Slightly taller cards, ensuring zero gesture-only traps for touch or keyboard users. |

---

## 5. Accessibility (WCAG 2.2 AA)

- **Color + icon + text:** All five pipeline statuses pair distinct hues with unique Lucide icons and explicit text labels; no state relies on color alone.
- **Display & motion controls:** Respects OS `prefers-reduced-transparency`, `prefers-contrast: more`, and `prefers-reduced-motion`, plus in-app **Reduced transparency**, **High contrast**, and **Hide salary & contact** toggles in the sidebar and command palette.
- **Keyboard & assistive tech:** Full tab order, visible `#1D4ED8` focus rings, Radix focus-trapped dialogs returning focus to the originating table row on close, `aria-live="polite"` status announcements, semantic `<fieldset>`/`<legend>` groups, keyboard-accessible `Move` menus on the Pipeline Board, and single-key shortcuts (`J/K`, `Enter`, `S`, `H`, `R`, `I`, `/`, `?`) automatically paused while typing.

---

## 6. What I would test with real recruiters next

1. **Career Timeline comprehension:** Ask 5–8 recruiters to evaluate 10 candidates (including freshers, sabbatical returners, and contract engineers) using only the table view to verify whether proportional bars reduce time-to-shortlist without introducing bias against short contract stints.
2. **Table scanability vs. horizontal scroll on 13" laptops (`1280px–1440px`):** Observe which of the 10 columns recruiters hide first via the Column Chooser and whether combining `Company + Designation` or making `Status` sticky-right tests better in live triage.
3. **Keyboard triage speed (`J/K/S/H/I/R`):** Measure whether power recruiters discover and adopt keyboard shortcuts and `⌘K` without onboarding prompts, or if subtle contextual hints are needed.
4. **Clash warning trust during scheduling:** Test whether surfacing interviewer overlaps inline prevents double-booking and what recruiters expect next (e.g., "suggest next free 45-min slot" vs. manual time adjustment).
5. **Privacy mode during hiring-manager syncs:** Validate which fields recruiters actually want masked when screen-sharing (current CTC, expected CTC, phone, email, or current company).
