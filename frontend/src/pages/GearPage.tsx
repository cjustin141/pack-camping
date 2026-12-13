import { useEffect, useRef, useState } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { getGear, type GearItem } from '../api/gear'
import GearDialog, { type GearAction } from './GearDialog'

type GearLoadState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; items: GearItem[] }

type GearListProps = {
  items: GearItem[]
  onAction: (action: GearAction, trigger: HTMLButtonElement) => void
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
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label={`Edit ${item.name}`}
              onClick={(event) => onAction({ type: 'edit', item }, event.currentTarget)}
              className="text-primary hover:text-primary"
            >
              Edit
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label={`Delete ${item.name}`}
              onClick={(event) => onAction({ type: 'delete', item }, event.currentTarget)}
              className="text-destructive hover:text-destructive"
            >
              Delete
            </Button>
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
  const dialogTriggerRef = useRef<HTMLButtonElement>(null)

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

  function openDialog(nextAction: GearAction, trigger: HTMLButtonElement) {
    dialogTriggerRef.current = trigger
    setAction(nextAction)
  }

  function restoreDialogFocus(event: Event) {
    event.preventDefault()
    dialogTriggerRef.current?.focus()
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
    dialogTriggerRef.current = addButtonRef.current
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1>Gear</h1>
        {state.status === 'ready' && (
          <Button
            ref={addButtonRef}
            type="button"
            onClick={(event) => openDialog({ type: 'create' }, event.currentTarget)}
          >
            Add gear
          </Button>
        )}
      </div>
      {state.status === 'loading' && <p role="status">Loading gear…</p>}
      {state.status === 'error' && (
        <Alert>
          <AlertDescription>
            <p>Couldn’t load your gear. Try again in a moment.</p>
            <Button type="button" onClick={retry} className="mt-2">
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      )}
      {state.status === 'ready' && <GearList items={state.items} onAction={openDialog} />}
      {action && (
        <GearDialog
          action={action}
          onSaved={saveItem}
          onDeleted={removeItem}
          onClose={() => setAction(null)}
          onCloseAutoFocus={restoreDialogFocus}
        />
      )}
    </>
  )
}
