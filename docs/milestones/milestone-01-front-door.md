# Milestone 1 — The Front Door

## Status
Original feature scope complete. CR-027 reopens the Front Door tracker while mobile password recovery awaits hosted setup and live verification; CR-028 adds conditional guidance for returning members who submit Create Account with an email they may have used before.

## Purpose
Provide the secure entry path into Lanternmere and establish a user's first Lodge.

## Intended features
- account registration
- email confirmation
- sign in and sign out
- protected authenticated routes
- automatic profile creation
- Lodge creation
- Lodge owner membership
- Lodge membership routing
- protected Hearth access
- secure Lodge invitations and role management (delivered in a later follow-up)

## Primary user flow
Create Account  
→ Confirm Email  
→ Sign In  
→ Protected Application  
→ Create Lodge  
→ Become Lodge Owner  
→ Enter The Hearth

## Visibility and permission rules
- Signed-out users cannot access protected application areas.
- Signed-in users without Lodge membership are routed to Lodge onboarding.
- Lodge-required routes verify membership server-side.
- Database RLS remains enabled.
- UI visibility is not authorization.

## Acceptance criteria
- Registration works.
- Email confirmation works.
- Sign in and sign out work.
- Profile creation works.
- Protected routes work.
- Lodge creation works.
- Lodge creator becomes owner.
- Lodge membership routing works.
- Hearth access is protected.
- Lint passes.
- Production build passes.

## Milestone boundary
Authentication and Lodge membership remain separate gates so onboarding routes can remain reachable.

## CR-031 - Requested account deletion after 30 days

Owner decision, November 4, 2026: when a user requests account deletion, delete the account and everything tied to it after 30 days. This is accepted scope, not an implemented workflow, and is separate from reversible 30-day inactivity/dormancy.

Before implementation, inspect existing account-access controls, ownership/foreign-key relationships, retention jobs and Storage cleanup. Reuse those mechanisms where suitable. The implementation must record the deletion request and due time, coordinate related-record and stored-file cleanup with final account removal, and handle retries without leaving a partially purged account. Account-linked weekly-progress targets must not block the purge through their required `updated_by` reference. Shared Lodge/Guild relationships need an explicit ownership/cleanup inventory so the account-wide requirement is fulfilled without accidentally deleting other members' accounts or contributions.

Acceptance must cover the 30-day boundary (no early purge), complete due-account cleanup, retry/failure recovery, authorization and isolation from unrelated accounts. Pending-deletion access and any cancellation UI are not specified by this decision. No real account deletion, hosted schema change or scheduled purge has been performed.

## Reconciliation note
Owner membership creation and role-aware authorization were part of the initial milestone. Secure Lodge invitations and role management were delivered in the September 19, 2026 follow-up recorded in `docs/project-status.md`; Lodge ownership transfer was delivered in the September 23 Lodge-management checkpoint. These later workflows must continue to preserve ADR-001.
