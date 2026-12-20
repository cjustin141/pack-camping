# Phase 4B — Trip management

[All walkthroughs](README.md) · [Phase 4 plan](../../frontend/docs/PHASE_4.md)

Alice creates a camping trip. Casey belongs to it and can read the details. Bob has an account but can't see the trip. How does the API tell them apart?

## 1. How the database represents a trip

[Trip.cs](../../backend/PackApi/Entities/Trip.cs) stores the destination, dates, notes and owner. [TripMember.cs](../../backend/PackApi/Entities/TripMember.cs) connects additional participants to trips.

```text
AspNetUsers.Id  ←  Trips.OwnerId
AspNetUsers.Id  ←  TripMembers.UserId
Trips.Id        ←  TripMembers.TripId
```

Each arrow points from a foreign key to the primary key it references. A user can own many trips, and each trip has one owner. Creating a trip takes one insert because the owner's ID lives on the trip itself.

Users can also join many trips, and each trip can have many additional participants. The **junction table** `TripMembers` represents that many-to-many relationship. If Alice owns trip 12 and Casey is user 5, adding Casey requires one row with `TripId = 12` and `UserId = 5`. Phase 4B seeds this row in tests. Phase 5 will add the joining workflow.

## 2. What PostgreSQL enforces

[ApplicationDbContext.cs](../../backend/PackApi/Data/ApplicationDbContext.cs) configures relationships through EF Core's Fluent API. The [AddTrips migration](../../backend/PackApi/Migrations/20261220163300_AddTrips.cs) translates those rules into database operations.

```csharp
members.HasKey(m => new { m.TripId, m.UserId });
```

This **composite primary key** makes the pair unique. Casey can join trip 12 and trip 13, but a second row for Casey on trip 12 would fail. The separate index on `(UserId, TripId)` helps look up memberships starting with a user.

- Foreign keys require the referenced users and trips to exist.
- Deleting a trip automatically deletes its membership rows. Deleting a user who still owns a trip is restricted.
- A check constraint requires `EndDate >= StartDate`. Same-day trips are valid. The API checks this too so the form can show a useful error.

## 3. Follow a create request

Alice sends `POST /api/trips` with her session cookie, a valid `X-CSRF-TOKEN` header and this JSON body.

```json
{
  "name": "Camping Weekend",
  "destination": "Algonquin",
  "startDate": "2027-05-14",
  "endDate": "2027-05-16",
  "notes": "Bring firewood"
}
```

1. **Controller.** [TripsController](../../backend/PackApi/Controllers/TripsController.cs) requires authentication through `[Authorize]`. The antiforgery filter checks the token on writes. ASP.NET Core binds the JSON to [TripRequest](../../backend/PackApi/DTOs/Trips/TripRequest.cs) and validates the required fields and dates.
2. **Service.** [TripService](../../backend/PackApi/Services/TripService.cs) assigns the caller as owner, trims text and converts blank notes to null. The request type has no ownership field, so sending an extra `ownerId` cannot assign the trip to Bob.
3. **Repository.** [TripRepository](../../backend/PackApi/Repositories/TripRepository.cs) calls `_db.Trips.Add(trip)` to start tracking the new entity. `SaveChangesAsync()` sends the insert to PostgreSQL and EF populates the generated ID.
4. **Response.** The controller returns `201 Created` with the saved trip and a `Location` header such as `/api/trips/12`. Alice can fetch that URL to reopen the trip.

The request and response shapes are **data transfer objects (DTOs)**. [TripResponse and TripSummary](../../backend/PackApi/DTOs/Trips/TripResponse.cs) both include `isOwner`, calculated for the current caller. Only the detail response includes notes.

### Where does Alice's ID come from?

```csharp
private int CallerId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
```

Phase 4A's [sign-in endpoint](../../backend/PackApi/Controllers/AuthController.cs) establishes a cookie session. On later requests, authentication middleware populates `User`. The controller reads the ID from a **claim**, a piece of information about that authenticated user.

### Why are there no trip interfaces?

[Program.cs](../../backend/PackApi/Program.cs) registers the trip service and repository as concrete classes. The gear classes use interfaces. Both approaches support constructor injection. With one implementation of each trip class and integration tests exercising the real database, the concrete registrations keep this flow small.

## 4. How the API decides what Alice, Casey and Bob can do

**Authentication** establishes who made the request. **Authorization** decides what that person can do with this particular trip.

The repository starts both list and detail queries with the same visibility rule.

```csharp
private IQueryable<Trip> VisibleTo(int userId) =>
    _db.Trips.Where(t => t.OwnerId == userId || t.Members.Any(m => m.UserId == userId));
```

`IQueryable` lets EF Core build a query before running it. The detail lookup adds the requested trip ID. Calling `SingleOrDefaultAsync()` executes the combined query in PostgreSQL. The list uses `ToListAsync()`. This is **deferred execution**.

For edits and deletes, `TripService.WriteAsync` first looks up the visible trip, then checks ownership before making a change.

| Caller | List | GET detail | PUT or DELETE |
| --- | --- | --- | --- |
| Alice, owner | Included | 200 | 204 |
| Casey, member | Included | 200 | 403 |
| Bob, outsider | Excluded | 404 | 404 |
| Signed out | 401 | 401 | 401 |

Casey gets `403 Forbidden` because she can see the trip but cannot change it. Bob gets the same `404 Not Found` as he would for a missing trip, so the response doesn't reveal whether the trip exists.

## 5. Verify it yourself

Start with [TripTests.cs](../../backend/PackApi.Tests/TripTests.cs) and follow `OnlyOwnersCanWriteAndOnlyParticipantsCanRead`. Each HTTP client has its own cookies. The test signs in three users, creates a trip, seeds Casey's membership and checks the table above. It reads the trip again after denied writes to verify nothing changed.

[MigrationTests.cs](../../backend/PackApi.Tests/MigrationTests.cs) starts with the original gear schema, inserts a tent, applies the later migrations and checks that the tent survived.

Follow the [test database setup](../../README.md#run-backend-integration-tests), then run the suite from the repository root.

```powershell
dotnet test backend/Pack.slnx
```

For a manual walkthrough, run the requests in [PackApi.http](../../backend/PackApi/PackApi.http) in order. Compare the create response with the list and detail responses. Look for the generated ID, the notes field and the caller's `isOwner` value.
