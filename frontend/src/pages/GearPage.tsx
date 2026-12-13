import { useEffect, useState } from 'react'
import { getGear, type GearItem } from '../api/gear'
import CreateGearDialog from './CreateGearDialog'

type GearLoadState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; items: GearItem[] }

function GearList({ items }: { items: GearItem[] }) {
  if (items.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-stone-300 px-5 py-8 text-center text-stone-600">
        Your gear list is empty.
      </p>
    )
  }

  return (
    <ul role="list" className="divide-y divide-stone-200 rounded-xl border border-stone-200">
      {items.map((item) => (
        <li
          key={item.id}
          className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
        >
          <span className="min-w-0 font-medium wrap-break-word">{item.name}</span>
          <span className="min-w-0 text-sm wrap-break-word text-stone-600">{item.category}</span>
        </li>
      ))}
    </ul>
  )
}

export default function GearPage() {
  const [state, setState] = useState<GearLoadState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [isCreateOpen, setIsCreateOpen] = useState(false)

  useEffect(() => {
    const controller = new AbortController()

    getGear(controller.signal)
      .then((items) => {
        if (!controller.signal.aborted) {
          setState({ status: 'ready', items })
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setState({ status: 'error' })
        }
      })

    return () => controller.abort()
  }, [attempt])

  function retry() {
    setState({ status: 'loading' })
    setAttempt((previous) => previous + 1)
  }

  function addItem(item: GearItem) {
    setState((previous) => previous.status === 'ready'
      ? { status: 'ready', items: [...previous.items, item] }
      : previous)
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1>Gear</h1>
        {state.status === 'ready' && (
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="rounded-lg bg-green-800 px-4 py-2 font-medium text-white hover:bg-green-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800"
          >
            Add gear
          </button>
        )}
      </div>
      {state.status === 'loading' && <p role="status">Loading gear…</p>}
      {state.status === 'error' && (
        <div className="rounded-xl border border-stone-300 px-5 py-4">
          <p role="alert">Couldn’t load your gear. Try again in a moment.</p>
          <button
            type="button"
            onClick={retry}
            className="mt-3 rounded-lg bg-green-800 px-4 py-2 font-medium text-white hover:bg-green-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800"
          >
            Retry
          </button>
        </div>
      )}
      {state.status === 'ready' && <GearList items={state.items} />}
      {isCreateOpen && (
        <CreateGearDialog onCreated={addItem} onClose={() => setIsCreateOpen(false)} />
      )}
    </>
  )
}
