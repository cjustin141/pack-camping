# Frontend project organization

Organize the frontend around its routed pages. Gear, Trips, Friends, and Settings provide a starting point for placing new code. Add folders as related files accumulate.

## Entry points

```text
src/
  main.tsx         # Mounts React and sets up the browser router
  App.tsx          # Defines the routes
  AppLayout.tsx    # Renders navigation and the active page
  index.css        # Imports Tailwind and defines global styles
  components/ui/  # Shared shadcn/ui components
  api/
    client.ts     # Handles HTTP requests and JSON responses
    gear.ts       # Defines the gear API calls and response type
  pages/
    GearPage.tsx   # Renders the Gear route
```

Trips, Friends, and Settings currently have placeholder content in `App.tsx`. Give each route a page file as its content grows.

## Growing a page

Keep page-specific UI in `pages/`. Once Gear has several related UI files, such as a list and a form, move them alongside the page into `pages/gear/`. Use the same approach for the other pages as needed.

## Calling the API

Add API functions and response types to a resource module under `api/`, such as `api/gear.ts`. Use `api/client.ts` for shared HTTP and JSON handling. Pages call the resource functions and manage loading, empty, and error states.

## When to add shared folders

- Add `features/` when a workflow spans pages. For example, Gear and Trips might share a catalog picker and its data-loading code.
- Use `components/ui/` for shadcn/ui components. Add them from `frontend/` with `npx shadcn add <component>`. Keep page-specific forms and behavior with their page.
- Consider `domains/` when substantial frontend business logic needs to be used independently of the pages.

See the [implementation plan](../../docs/IMPLEMENTATION_PLAN.md) for the build phases and checkpoints.
