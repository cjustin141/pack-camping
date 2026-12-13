# Frontend project organization

Organize the frontend around its routed pages. Gear, Trips, Friends, and Settings provide a starting point for placing new code. Add folders as related files accumulate.

## Entry points

```text
src/
  main.tsx         # Mounts React and sets up the browser router
  App.tsx          # Defines the routes
  AppLayout.tsx    # Renders navigation and the active page
  index.css        # Imports Tailwind and defines global styles
  pages/
    GearPage.tsx   # Renders the Gear route
```

Trips, Friends, and Settings currently have placeholder content in `App.tsx`. Give each route a page file as its content grows.

## Growing a page

Start with the gear list in `GearPage.tsx`. Once Gear has several related files, such as a list, a form, and API calls, move them alongside the page into `pages/gear/`. Use the same approach for the other pages as needed.

## When to add shared folders

- Add `features/` when a workflow spans pages. For example, Gear and Trips might share a catalog picker and its data-loading code.
- Add `components/` when multiple pages use the same UI component, such as a dialog or form field.
- Consider `domains/` when substantial frontend business logic needs to be used independently of the pages.

See the [frontend implementation plan](IMPLEMENTATION_PLAN.md) for the build phases and checkpoints.
