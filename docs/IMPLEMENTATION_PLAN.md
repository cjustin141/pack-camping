# Pack Camping implementation plan

This plan tracks the React frontend, ASP.NET Core API, and PostgreSQL database from the first gear screen through the shared trip and packing workflows. The current gear model has `id`, `ownerId`, `name`, and `category`. The personal catalog in the MVP also needs authenticated ownership, owned quantity, and optional notes. [Project plan](../PROJECT_PLAN.md) · [Frontend scripts](../frontend/package.json) · [Gear controller](../backend/PackApi/Controllers/GearController.cs) · [Gear response](../backend/PackApi/DTOs/Gear/GearResponse.cs)

## Phase 1 — Render a gear list

Phase 1 built the **Gear** page using local sample objects. Each row displays the item's name and category and uses its ID as the React key. [GearPage.tsx](../frontend/src/pages/GearPage.tsx)

- [x] Two items with the same name and different IDs both render.
- [x] An empty array shows “Your gear list is empty.” The screen fits a 320 px browser viewport without horizontal scrolling.

## Phase 2 — Read from the API

The Gear page calls `getGear` from the API service and renders loading, empty, and error states. The service requests `GET /api/gear` through the shared JSON client. Vite proxies `/api` to the local backend on port 5214. [Gear API](../frontend/src/api/gear.ts) · [Vite config](../frontend/vite.config.ts)

To run locally, configure the backend to use a migrated PostgreSQL database. Start it from the repo root with `dotnet run --project backend/PackApi --launch-profile http`. Run `npm run dev` from `frontend/` and open `/gear`.

- [x] A saved item appears after refreshing the page.
- [x] Stopping the API produces an error. After restarting it, Retry restores the list.

## Phase 3 — Create and edit gear

The **Add gear** dialog sends the name, category, and a temporary `ownerId` of `0` to `POST /api/gear`. The API saves the supplied owner ID, PostgreSQL generates the item ID, and the API returns `201 Created` with the saved item and its URL. The page adds the returned item to the list and closes the dialog.

Each gear row has **Edit** and **Delete** actions. Edit opens the form with the current name and category, and Delete asks for confirmation. Both requests use the existing item ID in the URL and return `204 No Content` on success. The list updates after the request succeeds.

- [x] Create an item and verify it appears immediately and after refreshing.
- [x] A failed create preserves form input. A second submission while saving sends no extra request.
- [x] Rename an item and refresh to verify the edit persisted.
- [x] Delete an item and refresh to verify it was removed.

## Phase 4 — Complete the first trip flow

Build and test the account and trip APIs before replacing the Trips placeholder. The [Phase 4 plan](PHASE_4.md) describes the proposed contracts, data model, screens, and acceptance tests. Complete these checkpoints in order.

- [x] **4A — Accounts.** Register, sign in, restore a session, and sign out through the API. Verify protected requests and CSRF checks.
- [x] **4B — Trips.** Migrate PostgreSQL and verify create, list, detail, edit, and delete through direct API tests with an owner, a member, and an outsider.
- [ ] **4C — Session UI.** Restore the signed-in user before showing trips. Handle expired sessions, sign-out, and account changes.
- [ ] **4D — Trip UI.** Alice creates a trip, refreshes its URL, edits its dates, sees it move between sections, and confirms deletion.
- [ ] **4E — Verification.** Before deletion, Bob opens Alice's URL in the same browser after switching accounts. No trip data appears, even briefly. Direct reads and writes fail. Run the full [acceptance checklist](PHASE_4.md#4e--acceptance-checklist).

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
