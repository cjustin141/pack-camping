# Phase 4 — Accounts and the first trip flow

[Implementation plan](IMPLEMENTATION_PLAN.md) · [MVP requirements](../../PROJECT_PLAN.md) · [Frontend organization](ORGANIZATION.md)

The first usable flow starts with an account and ends with a saved trip that only its participants can open. Everything below is proposed. Finish 4A and 4B against PostgreSQL before starting the React work.

## Scope and current gaps

- [PackApi](../../backend/PackApi/Program.cs) registers the gear service and repository. [ApplicationDbContext](../../backend/PackApi/Data/ApplicationDbContext.cs) contains only gear. Add Identity and trips through new migrations, preserving the initial migration and existing gear rows.
- [App.tsx](../src/App.tsx) already sends visitors to `/trips`. Replace that placeholder and reuse the existing navigation, form controls and confirmation dialog.
- Phase 5 adds invitations, joining, leaving, member management and itinerary rules. Use a seeded member in tests now. No membership UI or public join endpoint is needed here.
- **Gear remains shared demo data.** The current API accepts a supplied owner ID and reads all gear. Keep gear ownership in Phase 6 as planned. Until then, label Gear as shared demo data and keep personal gear out of it. Before a multi-user release, enforce ownership on every gear operation and decide how to handle legacy rows with owner ID `0`.

## 4A — Accounts API

Use ASP.NET Core Identity with integer user keys, unique normalized email addresses and cookie sessions. Extend the existing EF context with Identity and register authentication before authorization. Keep browser requests same-origin through the Vite proxy. Document local cookie settings and use HTTPS with secure, HTTP-only session cookies in production.

| Request | Input | Success |
| --- | --- | --- |
| GET `/api/auth/csrf` | Anonymous or signed in | 200 with `{ token }` and antiforgery cookie |
| POST `/api/auth/register` | `{ email, password }` | 201, account created, sign-in still required |
| POST `/api/auth/login` | `{ email, password }` | 200 with `{ id, email }` and session cookie |
| GET `/api/auth/me` | Session cookie | 200 with `{ id, email }` |
| POST `/api/auth/logout` | Session cookie | 204, session cookie cleared |

- Require the antiforgery request token in `X-CSRF-TOKEN` on account and trip writes, including registration and login. Fetch a fresh token after the identity changes. Reject missing or invalid tokens with 400 before mutation.
- Return 400 with field errors for invalid registration or duplicate email. Use the same 401 message for unknown email and incorrect password. Protected endpoints return 401 for missing or expired sessions without redirecting to HTML. Keep credentials, cookies and tokens out of logs.
- Add an xUnit integration project with a separate PostgreSQL test database and independent cookie clients. Exercise the real account endpoints and migrations. Record sample requests in [PackApi.http](../../backend/PackApi/PackApi.http) using local variables for credentials.

## 4B — Trip storage and API

### Relationships

| Table | Fields and rules |
| --- | --- |
| Trip | Generated integer `Id`, required `OwnerId` referencing a user, `Name`, `Destination`, `StartDate`, `EndDate`, nullable `Notes`. Index `OwnerId`. Restrict owner deletion while trips exist. |
| TripMember | Additional participants only. Composite primary key `(TripId, UserId)`, both foreign keys. Index `(UserId, TripId)`. Cascade membership deletion when a trip is deleted. |

The owner participates through `Trip.OwnerId`. Creating a trip requires one insert. Phase 5 must skip membership insertion for the owner. Use a single visibility rule for list and detail queries — the caller owns the trip or has a matching membership. Check ownership again for each update and delete.

### Contract

Use a shared create/edit body. Trim text, reject blank names and destinations, and normalize blank or omitted notes to null. Both dates are required. Use ISO calendar dates, .NET `DateOnly` and PostgreSQL `date`. Allow past and same-day trips. Enforce `endDate >= startDate` in the API and with a database check constraint.

```json
{
  "name": "Spring weekend",
  "destination": "Algonquin",
  "startDate": "2027-05-14",
  "endDate": "2027-05-16",
  "notes": "Meet at the west gate."
}
```

Derive ownership from the authenticated user. Ignore any supplied `ownerId`, `id` or `isOwner` in the body. A detail response adds `id` and caller-specific `isOwner` to the saved fields. A summary omits notes.

| Request | Success | Access |
| --- | --- | --- |
| POST `/api/trips` | 201 with detail and `Location: /api/trips/{id}` | Signed-in user becomes owner |
| GET `/api/trips` | 200 with summary array, including `[]` | Only visible trips, each once |
| GET `/api/trips/{id}` | 200 with detail | Owner or member |
| PUT `/api/trips/{id}` | 204 after full replacement of editable fields | Owner |
| DELETE `/api/trips/{id}` | 204 after deletion | Owner |

Return the same 404 for missing and inaccessible trips. Return 403 when a visible trip's non-owner attempts a write. Return 400 validation problem details with field errors for invalid input. Failed writes leave stored data unchanged.

Follow the existing controller, service and repository structure. Controllers map HTTP DTOs and status codes, services enforce business rules, and EF queries filter by caller before materialization. Document responses in Swagger. Prove the access matrix below directly against the API before building screens.

## 4C — Account screens and session state

1. Extend [client.ts](../src/api/client.ts) to preserve HTTP status and field errors, attach antiforgery headers to relevant writes and support empty POST responses. Keep gear calls working. Add typed `api/auth.ts` and `api/trips.ts` modules.
2. Add `/register` and `/login` under the existing router. After registration, prefill the email on sign-in. Show field errors, prevent double submission and offer a link between forms.
3. Check `/me` before rendering protected routes. Show progress while pending and Retry on network failure. For a 401, send the visitor to sign-in and preserve only an internal trip URL for return. Default to `/trips`.
4. Show email and Sign out in [AppLayout](../src/AppLayout.tsx). On logout or expiry, clear trip data and drafts, cancel outstanding reads and ignore late responses from the old session. A failed logout must show a retry action without claiming success.

## 4D — Trip screens

Keep related files in `pages/trips/`. Use a shared form for create and edit.

| Route | Behavior |
| --- | --- |
| `/trips` | Show Create trip, name links, destination and date ranges. Distinguish loading, failed load with Retry, no trips, and an empty section. |
| `/trips/new` | Validate locally and display server errors alongside fields. On 201 navigate to `/trips/{id}` using the returned ID. Cancel returns to the list. |
| `/trips/:id` | Fetch by URL on every fresh visit. Show all saved fields. Only owners see Edit and Delete. Show a neutral unavailable message and a list link on 404. |
| `/trips/:id/edit` | Load saved values, check `isOwner`, and prevent member edits even via direct navigation. Cancel returns to detail. After 204 refetch detail and refresh the list on return. |

**Date grouping.** Compare date strings with today's local calendar date. Upcoming includes ongoing trips and trips ending today, ordered by start date ascending. Past starts the day after the end date, ordered by end date descending. Break ties by ID ascending. Avoid UTC conversions that shift displayed dates.

**Saving and deleting.** Keep trip input on validation and recoverable network failures. Disable repeat submissions while pending. If a create response is lost, offer to check the list before resubmitting. Confirm deletion by trip name. Cancel sends no request. After success return to the refreshed list. On failure keep the trip visible with a retry action unless access has been lost.

## 4E — Acceptance checklist

Run direct API tests with valid bodies and antiforgery tokens so an unrelated validation failure cannot mask a permissions bug. Alice creates the trip, Casey is a seeded member and Bob has no membership.

| Caller | List | Detail | Edit | Delete |
| --- | --- | --- | --- | --- |
| Signed out | 401 | 401 | 401 | 401 |
| Alice | Included once | 200, owner | 204 | 204 |
| Casey | Included once | 200, member | 403 | 403 |
| Bob | Excluded | 404 | 404 | 404 |

### Backend integration tests

- [ ] Migrate both an empty database and one with existing gear. Gear rows survive. Duplicate membership and reversed dates fail at the database level.
- [ ] Register, reject duplicate email, reject invalid credentials, sign in, restore via `/me`, sign out and verify the client receives 401 on the next protected read.
- [ ] Anonymous create returns 401 with a valid anonymous token. Missing and incorrect tokens block writes. A forged owner ID cannot assign or transfer a trip.
- [ ] Follow the create Location and compare saved values. Test blank fields, missing or malformed dates, reversed dates, same-day trips and clearing notes on edit.
- [ ] Exercise every matrix cell on independent fixtures. Verify denied writes leave the trip intact. Deletion removes memberships, leaves other trips intact and makes the old URL return 404.

### Browser and component tests

- [ ] Alice registers, signs in, sees an empty list, creates a trip and refreshes its detail URL. Signing in from a protected deep link returns her to that trip.
- [ ] With today fixed at 2027-05-15, trips ending May 14 are past. Trips ending May 15 are upcoming. Edit across the boundary, refresh and verify order and dates.
- [ ] Simulate slow reads, a failed save, a double click and a failed delete. Verify Retry, preserved input, one pending request per action and cancellation without mutation.
- [ ] Switch from Alice to Bob in one browser. Try Back, a delayed Alice response and her saved URL. No Alice data appears. Casey can read details and has no edit or delete controls.
- [ ] Alice cancels deletion, then confirms it. Refresh the list and revisit the old URL to verify removal.
- [ ] Complete the flow by keyboard and at 320 px width. Check labels, error focus, dialog focus return and horizontal overflow.
- [ ] Add Vitest and React Testing Library coverage for grouping, session changes and form failures. Run backend tests, frontend tests, build and lint. Document setup and test commands in the README. Keep the full collaboration Playwright scenario in Phase 7.
