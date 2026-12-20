# Full-Stack Camping App

A collaborative camping trip planner that helps groups organize their itinerary, decide what to pack, and keep track of who is bringing each item.

Instead of coordinating trip details across group chats and spreadsheets, participants share one plan with daily activities and a gear checklist.

## Planned features

- Create trips with dates, a destination, and trip notes.
- Invite participants and manage trip membership.
- Build a day-by-day itinerary.
- Maintain a reusable personal gear catalog.
- Add required gear to a trip and let participants claim quantities to bring.
- Track outstanding gear and packing progress without duplicate or excess claims.

## Project goals

Build practical experience in backend and full-stack development, with an emphasis on relational data modeling, API design, authorization, database transactions, concurrency, testing, and deployment.

## Proposed stack

React and TypeScript frontend, ASP.NET Core Web API backend, and PostgreSQL database. Docker Compose for local development and GitHub Actions for CI. AWS deployment is a later milestone.

The frontend, backend, and supporting documentation will live in one monorepo.

## Status

The API supports gear CRUD, cookie-based accounts and participant-only trip CRUD. The React app currently supports gear CRUD. Gear is shared demo data accessible without authentication. Account and trip screens are planned.

## Run the API locally

Use the .NET 10 SDK, dotnet-ef 10 and PostgreSQL. Set `ConnectionStrings__DefaultConnection` in your local environment for the development database. Run from the repository root.

```powershell
dotnet ef database update --project backend/PackApi
dotnet run --project backend/PackApi --launch-profile http
```

The development profile allows HTTP cookies on localhost port 5214. Other environments require HTTPS for cookies. The Vite proxy forwards `/api` to the development server.

Use [PackApi.http](backend/PackApi/PackApi.http) with VS Code REST Client, cookie persistence enabled and local environment variables `PACK_HTTP_EMAIL` and `PACK_HTTP_PASSWORD`. Fetch a new CSRF token after signing in or out. See the [account contract](docs/PHASE_4.md#4a--accounts-api).

## Run backend integration tests

Set `PACK_TEST_POSTGRES` to a local PostgreSQL connection string with permission to create databases. The fixture replaces the database name with a random `pack_test_` name, applies migrations and removes that database after the tests.

```powershell
dotnet test backend/Pack.slnx
```

See [PROJECT_PLAN.md](PROJECT_PLAN.md) for requirements, milestones, and the stack and skills checklist.

See the [implementation plan](docs/IMPLEMENTATION_PLAN.md) for phase checkpoints. Browse the [phase walkthroughs](docs/walkthrough/README.md) for explanations of how the code works and why we made each design decision.

See [TODO.md](TODO.md) for future application improvements.
