import { NavLink, Outlet } from 'react-router'

const navigation = [
  { to: '/trips', label: 'Trips' },
  { to: '/gear', label: 'Gear' },
  { to: '/friends', label: 'Friends' },
  { to: '/settings', label: 'Settings' },
]

export default function AppLayout() {
  return (
    <div className="min-h-dvh bg-stone-100 text-stone-900 md:grid md:grid-cols-[14rem_minmax(0,1fr)]">
      <header className="border-b border-stone-200 bg-white p-4 md:border-r md:border-b-0 md:p-6">
        <p className="mb-4 text-lg font-bold text-green-950">Pack Camping</p>
        <nav aria-label="Main navigation" className="flex flex-wrap gap-1 md:flex-col">
          {navigation.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              className="rounded-lg px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800 aria-[current=page]:bg-green-100 aria-[current=page]:text-green-950"
            >
              {label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="mx-auto w-full max-w-5xl p-4 sm:p-8">
        <div className="rounded-xl border border-stone-200 bg-white p-5 sm:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
