# React frontend implementation plan

Start with one gear screen that reads from the existing API. The React, TypeScript, and Vite scaffold is already in place. The current gear model has `id`, `ownerId`, `name`, and `category`. The personal catalog in the MVP also needs authenticated ownership, owned quantity, and optional notes. [Project plan](../../PROJECT_PLAN.md) · [Frontend scripts](../package.json) · [Gear controller](../../backend/PackApi/Controllers/GearController.cs) · [Gear response](../../backend/PackApi/DTOs/Gear/GearResponse.cs)

## Phase 1 — Render a gear list

From `frontend/`, run `npm ci` and `npm run dev`. Sketch the populated and empty screens and write down which fields each needs. Replace the starter screen with a **Gear** heading and a list built from local objects. Show each item's name and category and use its ID as the React key. [App.tsx](../src/App.tsx)

- [ ] Two items with the same name and different IDs both render.
- [ ] An empty array produces a helpful empty state, and the screen fits a phone.
- [ ] Run `npm run lint` and `npm run build`, then make a focused commit. This is a good stopping point for the first session.

## Phase 2 — Read from the API

Connect the same screen to `GET /api/gear`. Configure Vite to proxy `/api` to the local backend so the component can use a relative URL. Add loading, failure, and retry states.

- [ ] A saved item appears after refreshing the page.
- [ ] Stopping the API produces an error. After restarting it, Retry restores the list.

## Phase 3 — Create and edit gear

Sketch how a form value becomes a request and how a successful response updates the list. Implement create first, then edit and delete. Confirm what the backend expects for `id` and `ownerId` before wiring up writes. Create returns `201` with an item. Successful updates and deletes return `204` with an empty body.

- [ ] Create an item, rename it, and refresh to verify the edit persisted. Delete it and refresh again.
- [ ] A failed save preserves form input. A second click while saving sends no extra request.

## Phase 4 — Complete the first trip flow

Once account and trip endpoints are available, build registration, sign-in, sign-out, trip list, create, and detail screens in that order. Add upcoming and past sections, date validation, and owner controls for editing and deleting a trip.

- [ ] Alice can create a trip and reopen its URL after refreshing.
- [ ] When Bob signs in and opens that URL, the API denies access and the screen displays none of Alice's trip data.

## Phase 5 — Add collaboration

Build owner invite controls and the join screen first. Then add member removal, leaving a trip, and itinerary entries grouped by day, with editing and reordering. Handle expired invites, invalid dates, and stale edits where the action happens.

- [ ] Bob joins Alice's trip twice and appears once. Both can edit the itinerary.
- [ ] Open one entry in two sessions. A stale save gives the second editor a chance to recover their changes.

## Phase 6 — Complete the packing workflow

Extend the gear screen into a personal catalog when the API supports ownership, quantity, and notes. Add manual and catalog-based trip requirements, followed by claims and packed status. Show who is bringing each item and how many are still needed. Ask for confirmation before deleting a requirement and its claims.

- [ ] Alice and Bob try to claim the final unit. One succeeds and the other sees refreshed availability.
- [ ] Changing a claim quantity clears its packed status. Removing Bob releases his claims.
- [ ] Editing a catalog item leaves its trip copy intact.

## Phase 7 — Verify the MVP

Add React Testing Library coverage for form failures and conflict recovery, then a Playwright test for the create → invite → join → pack flow. Document how to run the application from a fresh checkout.

- [ ] The main workflow passes end to end and works by keyboard and at phone width.
- [ ] Loading, empty, success, and failure states are distinguishable.
- [ ] Frontend build, lint, and tests pass.
