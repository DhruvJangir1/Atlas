# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Busy students managing assignments, homework, and tests in one place. Their main job is a quick glance at their schedule and what is coming up; they also update the calendar when a test or quiz gets shifted. Secondary audience: students who forget upcoming tests or leave work until the night before and need an earlier nudge.

## Product Purpose

Atlas gives students one familiar place to see upcoming schoolwork and its timing, so they can notice what is due without maintaining an elaborate routine. Success means a student can check what is coming, adjust it when plans change, and get reminded at a time they chose before a deadline sneaks up.

## Positioning

A Google Calendar-style calendar for schoolwork, paired with per-event reminders at arbitrary exact times. The calendar uses the interface students already know — week/month navigation, a mini calendar for jumping to a date, and a day/week/month/year selector where the arrows step by the active unit. Unlike a plain calendar, each event can carry multiple independent reminders (date and time, down to seconds) chosen by the student.

## Operating Context

Checked as a brief schedule look, then updated when a test or quiz moves. Events carry a title, subject, color, date, and time; reminders are separate rows attached to an event. Authentication is through Clerk; PostgreSQL stores the user profile, events, and reminders, accessed by the backend through Prisma ORM. The prototype assumes the student stays in one timezone. Delivery of reminder emails is not part of this version.

## Capabilities and Constraints

- Day, Week, Month, and Year views; arrow navigation moves by the active unit; Today jumps back to the current date; mini calendar jumps to a date.
- Create, edit, and delete events with title, subject, color, date, and time. Edit and delete currently apply locally only; backend update/delete endpoints are not yet implemented (open decision for a later version).
- Multiple independent reminder rows per event, each with its own date and time input; a `+` control adds the next row.
- Version-one scope: calendar-like look, setting reminders, authentication, and PostgreSQL integration through Prisma ORM.
- Reminders are stored and displayed only for now. Email delivery through Resend and Supabase `pg_cron` is explicitly deferred, not shipped product truth in this version.
- Reminder rows inherit `createdBy`, `subject`, `createdAt`, and `eventTitle` from their event; the database enforces this with triggers so clients cannot forge inherited fields.
- Backend queries explicitly scope user-owned data to the authenticated Atlas user. SQL migrations define RLS policies that map the Clerk `sub` claim to an internal user id; the current direct ORM connection does not configure database roles/claims for those policies. Identity-sensitive actions run server-side. PostgreSQL does not store passwords.
- Terminology: events, reminders, subject, color, and the four named views (`Day`, `Week`, `Month`, `Year`).
- Dark mode option is available in the current UI.

## Brand Commitments

Name: Atlas. The Google Calendar-like interface is a binding product requirement, not merely visual inspiration: navigation, mini calendar, view selector, and unit-based arrows should stay familiar. Landing-page imagery exists at `src/assets/hero.png`. No confirmed voice or personality has been established.

## Evidence on Hand

`PRD.md` (audience, calendar behavior, reminder rules, data model, v1 constraints), `Frontend-System-Design.md` and `Backend-System-Design.md` (component structure, flows, architecture), `src/` (current UI with Clerk auth), `backend/src/` (Prisma ORM and REST API for session and event create/read), `backend/src/prisma/` (ORM runtime/contract/artifacts), and `supabase/migrations/` (canonical SQL helpers, triggers, grants, and RLS). Note: `Frontend-System-Design.md` describes a frontend-only prototype with no backend or auth; the current code has moved past that, so treat it as historical evidence rather than current state. No real user content, testimonials, or usage data are present.

## Product Principles

- Familiarity wins: keep calendar navigation close to what students already know from Google Calendar.
- A glance is enough: surface upcoming work quickly, without asking students to maintain a routine.
- Reminders are explicit: students choose the exact date and time, and can add as many as they need.
- Student data stays private: identity checks belong server-side and backend queries scope records to the authenticated owner.
- Keep v1 narrow: calendar, reminders, auth, and PostgreSQL; defer notification delivery and advanced endpoints.

## Accessibility & Inclusion

Must be responsive on all devices (desktop and mobile), as stated in the PRD. No specific accessibility standard or user need has been established yet.
