import { NavLink, Outlet } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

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
            <Button
              key={to}
              asChild
              variant="ghost"
              className="h-9 justify-start px-3 text-muted-foreground aria-[current=page]:bg-accent aria-[current=page]:text-accent-foreground"
            >
              <NavLink to={to}>{label}</NavLink>
            </Button>
          ))}
        </nav>
      </header>

      <main className="mx-auto w-full max-w-5xl p-4 sm:p-8">
        <Card className="block p-5 text-base sm:p-8">
          <Outlet />
        </Card>
      </main>
    </div>
  )
}
