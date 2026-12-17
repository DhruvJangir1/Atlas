# Atlas Design System

## Creative North Star: The Editorial Planner

Atlas should feel like a thoughtful study planner: editorial in its typography and hierarchy, familiar in its calendar behavior, and calm enough for a quick check between classes. The calendar remains the primary working surface. Make upcoming work easy to scan, give dates and events clear structure, and keep decoration subordinate to the schedule.

The interface is calm and practical rather than playful or productivity-gamified. Use soft lift sparingly to separate important surfaces, not to make the calendar feel like a stack of cards.

## Visual foundations

### Color

The light calendar uses a warm, low-contrast foundation:

- App canvas: `#fbfaf8`
- Primary surfaces: `#ffffff`
- Main text: `#35332f`; secondary text uses muted warm grays
- Calendar rules and separators: approximately `#e9e6e0` to `#efede8`
- Atlas accent: muted terracotta, centered on `#d8896d`
- Primary action: `#cf8065`

Use the terracotta accent for selected dates, today markers, primary actions, and small brand details. Event colors are user-selected: show them as a narrow leading stripe and a light tint, preserving readable event text.

Dark mode is available in the calendar workspace. Its canvas is `#121110`, with raised surfaces at `#1b1a18`, controls around `#232220`, and subtle borders at `#2f2d2a` or `#3a3835`. Keep text warm off-white rather than pure white. Event fills become darker tints of their chosen colors. Landing and account pages currently use the light palette.

### Typography

- **DM Sans** is the workhorse for body copy, controls, calendar labels, and event details.
- **Manrope** supports the Atlas wordmark and calendar headings, with compact, slightly tightened heading spacing.
- Landing and account-page hero headings use **Fraunces** for an editorial serif contrast.

Keep the calendar dense but legible: weekday labels and supporting metadata are small and muted; dates, event titles, and page headings receive the strongest hierarchy. Use uppercase, letter-spaced labels only for short section markers.

### Shape and elevation

Prefer restrained geometry: controls and form fields are generally 6–9px rounded, the event dialog is 12px, and the marketing preview/account card use larger 18–24px corners. Use soft shadows for the create control, floating menus, landing previews, account card, and event dialog. Calendar cells should rely on alignment and fine borders, not shadows.

## Layout and components

### Calendar workspace

The desktop workspace pairs a 72px top bar with a 250px sidebar and a flexible calendar area. The header groups the Atlas identity, Today and date navigation, active view, sync status, theme control, and account actions. Keep the four calendar views—Day, Week, Month, Year—and familiar date navigation consistent; the mini calendar is a secondary way to jump to a date.

The calendar grid is the dominant surface. Use fine warm-gray rules, restrained hover fills, muted out-of-range dates, and a subtle inset outline for selection. Today is identified with the terracotta circular date marker and a lightly warmed cell. Year view uses separated month panels rather than a continuous grid.

Event chips are compact, left-aligned, and clipped to their cell. Their color stripe carries the event color; the tinted background should remain secondary to the title and time.

### Event editor

Present event creation and editing in a centered, white dialog with a subdued scrim and soft lift. The title is the strongest form element, followed by clearly labeled event details and a separated reminders section. Reminder rows are independent, compact inputs; the add-reminder action is text-like rather than another prominent button. Keep save as the primary action, cancel secondary, and delete visually distinct.

### Landing and account pages

The landing and account surfaces use a subtle warm vertical background gradient. Give the hero generous whitespace and a large editorial heading, followed by concise supporting copy, a short facts line, and a clear group of account actions. The landing header keeps the Atlas mark on the left and a Sign in button on the right. Pair the landing message with a labeled sample calendar: a mini-month date selector beside the active view, Day, Week, Month, and Year controls, and student-colored events. Let visitors navigate dates, select dates, and add, edit, or remove sample events; make clear that these changes stay in the preview and are not saved to an account. At narrow widths, keep the mini-month selector and reflow week/day event details into a readable list. Below it, use an editorial three-step story to explain event details, calendar navigation, and saved reminder times, then two more editorial sections: a before/after example of a quiz moving to a new slot, and a sample event with multiple exact reminder times. State plainly that reminder times are stored and displayed but notifications are not sent yet. Close with a plain-language Good to know disclosure group about notification scope, familiar views, and account-level privacy, then a second account action group; keep privacy reassurance grounded in the product's actual account-level data access.

The account page centers a softly elevated panel with an Atlas-owned heading and concise instructions, followed by the authentication form integrated into the same surface. Keep the form aligned with the panel and avoid duplicating the provider heading or product name. Sign-in stays focused on signing in; account creation starts from the landing page. Preserve the same terracotta action color and warm neutral text used by the calendar.

The sign-in screen pairs an editorial introduction on the left with the form panel on the right. Both columns share a single top line inside the page shell and therefore begin at the same vertical distance below the header; do not add a per-column top offset.

## Interaction and responsive behavior

- Buttons, inputs, and calendar cells use modest hover changes; avoid dramatic motion or decorative transitions.
- The landing preview uses a compact black pointer that forms on mouse entry and follows the pointer across the full preview card, including its controls and caption; it has no trail and returns to the native cursor outside the card. Reduced-motion mode removes the entrance transform.
- Keyboard focus is visible as a 2px terracotta outline with offset.
- Disabled save actions are visibly subdued; out-of-range dates and secondary labels use lower-emphasis text colors.
- At widths up to 760px, the calendar header and sidebar compact, the sidebar becomes a horizontal strip, and the mini-calendar reduces to its month heading. Month events become color markers to preserve grid space. Day and week views retain enough vertical room to scroll.
- Year view changes from three columns to two. Reminder rows may wrap, and calendar/form content should remain usable at narrow widths.

## Guardrails

- Keep calendar navigation and the Day / Week / Month / Year model familiar; do not trade scanability for novelty.
- Maintain the warm neutral foundation and use terracotta as a purposeful accent, not a large decorative field.
- Let student-selected event colors remain distinct while preserving text readability in both themes.
- Keep depth soft and sparse. Strong elevation is reserved for overlays and a small number of key surfaces.
- Keep landing and account headings editorial with Fraunces; keep the supporting interface typography clear and practical.

## Source of truth

This document records the current implementation in `src/App.css` and `src/index.css`, including the calendar, dark theme, landing page, and account page. When visual behavior changes, update this document alongside the relevant styles. `PRODUCT.md` remains the source for product behavior and scope.
