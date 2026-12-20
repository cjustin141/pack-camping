# Phase 4A — Accounts and sign-in

[All walkthroughs](README.md) · [Phase 4 plan](../PHASE_4.md) · [Next: Trip management](phase-4b-trip-management.md)

Alice registers, signs in and refreshes the page. How does the API still know who she is? Follow her requests through [AuthController.cs](../../backend/PackApi/Controllers/AuthController.cs). The key distinction is that registration creates a database record, while signing in gives her browser a session cookie.

## 1. Where do `users` and `sessions` come from?

Look at the class declaration, just above the first endpoint.

```csharp
public class AuthController(UserManager<IdentityUser<int>> users,
    SignInManager<IdentityUser<int>> sessions, IAntiforgery antiforgery) : ControllerBase
```

This is a C# **primary constructor**. Its parameters are available inside the controller's methods. Compare it with [GearController.cs](../../backend/PackApi/Controllers/GearController.cs), where a separate constructor assigns a dependency to a private field. Both use constructor injection.

| Parameter | What the controller uses it for |
| --- | --- |
| `users` | `UserManager` creates accounts and looks them up by email or signed-in identity. |
| `sessions` | `SignInManager` checks credentials, signs the browser in and signs it out. |
| `antiforgery` | `IAntiforgery` supplies the token pair used to protect writes. |

The names on the right of each type are local choices. You could rename `users` to `userManager` throughout the controller. The **type** tells ASP.NET Core's dependency injection container which service to supply.

[Program.cs](../../backend/PackApi/Program.cs) registers Microsoft's Identity services and connects them to EF Core.

```csharp
builder.Services.AddIdentity<IdentityUser<int>, IdentityRole<int>>(options =>
    options.User.RequireUniqueEmail = true)
    .AddEntityFrameworkStores<ApplicationDbContext>();
```

`IdentityUser<int>` is Identity's user model with an integer primary key. To explore a call like `users.CreateAsync(...)` in VS Code, put the cursor on `CreateAsync` and press **F12** to open its definition or framework metadata.

## 2. Follow Alice's requests

All paths below start with `/api/auth`. Use one browser or HTTP client that keeps cookies between requests.

| Step | Request | What to look for |
| --- | --- | --- |
| 1 | GET `/csrf` | The response sets an antiforgery cookie and returns a request token in JSON. Send that token in the `X-CSRF-TOKEN` header on writes. |
| 2 | POST `/register` | Alice sends her email and password. A 201 means the account exists. Calling `/me` now still returns 401. |
| 3 | POST `/login` | The same credentials return 200 with Alice's ID and email. The response also sets the authentication cookie. |
| 4 | GET `/me` | The browser sends the cookie. The API returns Alice's ID and email without asking for her password again. |
| 5 | GET `/csrf` | Alice is now signed in. Replace the anonymous request token with the new one. |
| 6 | POST `/logout` | The fresh token allows the write. The response clears the session cookie and returns 204. A subsequent `/me` returns 401. |

### What gets saved during registration?

The controller uses Alice's email for both `UserName` and `Email`, then calls `await users.CreateAsync(user, request.Password)`. Identity validates the account and password, hashes the password and saves the user through EF Core. The `AspNetUsers` row contains a password hash. The API's `AccountResponse` exposes only the ID and email.

Why check for duplicates twice? Two registrations could both pass Identity's email lookup before either saves. The unique index on normalized email in [ApplicationDbContext.cs](../../backend/PackApi/Data/ApplicationDbContext.cs) lets PostgreSQL reject the second insert. The controller converts that conflict into a 400 email validation error.

### How does sign-in survive a refresh?

```csharp
await sessions.PasswordSignInAsync(user, request.Password,
    isPersistent: false, lockoutOnFailure: true);
```

The first flag requests a browser-session cookie. The second counts failed password attempts toward Identity's lockout policy. An unknown email and an incorrect password both produce the same 401 message.

On the next request, `UseAuthentication()` reads the cookie and populates `User` with the caller's identity. Then `UseAuthorization()` checks requirements such as `[Authorize]` on `/me`. Inside that action, `users.GetUserAsync(User)` retrieves Alice's account. Phase 4B uses the same identity to determine who owns a trip.

### Why fetch a second CSRF token?

Browsers can send cookies automatically. To protect against cross-site request forgery (CSRF), `[AutoValidateAntiforgeryToken]` also checks a request token on writes. The token must match the antiforgery cookie and the current identity. The token Alice got as an anonymous visitor fails after login, even in the same browser. Fetch a fresh one after signing in or out, before the next write.

## 3. What the Identity migration files do

| File | Role |
| --- | --- |
| [AddIdentity.cs](../../backend/PackApi/Migrations/20261220035655_AddIdentity.cs) | `Up()` creates Identity tables, indexes and relationships. `Down()` reverses those changes. |
| [AddIdentity.Designer.cs](../../backend/PackApi/Migrations/20261220035655_AddIdentity.Designer.cs) | Preserves the EF model as it looked immediately after this migration. |
| [ApplicationDbContextModelSnapshot.cs](../../backend/PackApi/Migrations/ApplicationDbContextModelSnapshot.cs) | Tracks the latest model for generating the next migration. It now includes Phase 4B's trip tables too. |

Commit all three files. Review the generated operations in `Up()` and `Down()` before applying a migration. Rolling back this one would drop the account tables and their data.

## 4. Verify the flow

Follow the [test database setup](../../README.md#run-backend-integration-tests), then run just the account tests from the repository root.

```powershell
dotnet test backend/Pack.slnx --filter FullyQualifiedName~AuthTests
```

Start with `SessionIsPrivateAndLogoutRequiresFreshToken` in [AuthTests.cs](../../backend/PackApi.Tests/AuthTests.cs). Watch Alice's client receive 200 from `/me` while a second client receives 401. Then compare the two logout attempts. The first returns 400 with the old token, and the second succeeds after `RefreshToken`.

To reproduce it manually, use the account requests in [PackApi.http](../../backend/PackApi/PackApi.http). Skip the trip examples and go straight from the authenticated token request to sign-out.
