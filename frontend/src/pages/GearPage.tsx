import { useEffect, useRef, useState } from 'react'
import { getGear, type GearItem } from '../api/gear'
import GearDialog, { type GearAction } from './GearDialog'

type GearLoadState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; items: GearItem[] }

type GearListProps = {
  items: GearItem[]
  onAction: (action: GearAction) => void
}

function GearList({ items, onAction }: GearListProps) {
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
          className="flex items-center justify-between gap-2 px-3 py-4 sm:gap-4 sm:px-5"
        >
          <div className="min-w-0 wrap-anywhere">
            <p className="font-medium">{item.name}</p>
            <p className="text-sm text-stone-600">{item.category}</p>
          </div>
          <div className="flex shrink-0 gap-1 sm:gap-2">
            <button
              type="button"
              aria-label={`Edit ${item.name}`}
              onClick={() => onAction({ type: 'edit', item })}
              className="rounded-lg px-2 py-2 text-sm font-medium text-green-800 hover:bg-green-50 focus-visible:outline-2 focus-visible:outline-green-800 sm:px-3"
            >
              Edit
            </button>
            <button
              type="button"
              aria-label={`Delete ${item.name}`}
              onClick={() => onAction({ type: 'delete', item })}
              className="rounded-lg px-2 py-2 text-sm font-medium text-red-700 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-700 sm:px-3"
            >
              Delete
            </button>
          </div>
        </li>
      ))}
    </ul>
  )
}

export default function GearPage() {
  const [state, setState] = useState<GearLoadState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [action, setAction] = useState<GearAction | null>(null)
  const addButtonRef = useRef<HTMLButtonElement>(null)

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

  function saveItem(item: GearItem) {
    setState((previous) => {
      if (previous.status !== 'ready') return previous

      const items = action?.type === 'edit'
        ? previous.items.map((existing) => existing.id === item.id ? item : existing)
        : [...previous.items, item]
      return { status: 'ready', items }
    })
  }

  function removeItem(id: number) {
    setState((previous) => previous.status === 'ready'
      ? { status: 'ready', items: previous.items.filter((item) => item.id !== id) }
      : previous)
    addButtonRef.current?.focus()
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1>Gear</h1>
        {state.status === 'ready' && (
          <button
            ref={addButtonRef}
            type="button"
            onClick={() => setAction({ type: 'create' })}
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
      {state.status === 'ready' && <GearList items={state.items} onAction={setAction} />}
      {action && (
        <GearDialog
          action={action}
          onSaved={saveItem}
          onDeleted={removeItem}
          onClose={() => setAction(null)}
        />
      )}
    </>
  )
}
