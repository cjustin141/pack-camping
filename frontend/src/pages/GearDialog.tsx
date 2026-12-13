import { useEffect, useRef, useState, type FormEvent } from 'react'
import { createGear, deleteGear, updateGear, type GearItem } from '../api/gear'

export type GearAction =
  | { type: 'create' }
  | { type: 'edit' | 'delete'; item: GearItem }

type GearDialogProps = {
  action: GearAction
  onSaved: (item: GearItem) => void
  onDeleted: (id: number) => void
  onClose: () => void
}

const inputClass = 'mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 focus-visible:outline-2 focus-visible:outline-green-800'
const titles = { create: 'Add gear', edit: 'Edit gear', delete: 'Delete gear' }

export default function GearDialog({ action, onSaved, onDeleted, onClose }: GearDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const savingRef = useRef(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const isDelete = action.type === 'delete'
  const existingItem = action.type === 'create' ? undefined : action.item

  useEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  function close() {
    dialogRef.current?.close()
    onClose()
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (savingRef.current) return

    const fields = new FormData(event.currentTarget)
    const name = String(fields.get('name') ?? '').trim()
    const category = String(fields.get('category') ?? '').trim()

    if (!isDelete && (!name || !category)) {
      setError('Enter a name and category.')
      return
    }

    savingRef.current = true
    setIsSaving(true)
    setError('')

    try {
      if (action.type === 'delete') {
        await deleteGear(action.item.id)
        close()
        onDeleted(action.item.id)
      } else if (action.type === 'edit') {
        const item = { ...action.item, name, category }
        await updateGear(item)
        onSaved(item)
        close()
      } else {
        const item = await createGear({ ownerId: 0, name, category })
        onSaved(item)
        close()
      }
    } catch {
      setError(isDelete ? 'Couldn’t delete your gear. Try again.' : 'Couldn’t save your gear. Try again.')
    } finally {
      savingRef.current = false
      setIsSaving(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="gear-dialog-title"
      aria-describedby={isDelete ? 'delete-gear-description' : undefined}
      className="m-auto max-h-[calc(100%-2rem)] w-[calc(100%-2rem)] max-w-sm overflow-y-auto rounded-xl bg-white p-5 text-stone-900 shadow-xl backdrop:bg-stone-950/50 sm:p-6"
      onCancel={(event) => {
        event.preventDefault()
        if (!savingRef.current) close()
      }}
    >
      <h2 id="gear-dialog-title" className="mb-4 text-xl font-bold text-green-950">
        {titles[action.type]}
      </h2>
      <form onSubmit={submit}>
        {isDelete ? (
          <p id="delete-gear-description" className="wrap-anywhere">
            Delete <strong>{action.item.name}</strong> from your gear list?
          </p>
        ) : (
          <fieldset disabled={isSaving} className="space-y-4">
            <label className="block text-sm font-medium">
              Name
              <input name="name" type="text" required defaultValue={existingItem?.name} className={inputClass} />
            </label>
            <label className="block text-sm font-medium">
              Category
              <input name="category" type="text" required defaultValue={existingItem?.category} className={inputClass} />
            </label>
          </fieldset>
        )}
        {error && <p role="alert" className="mt-4 text-sm text-red-800">{error}</p>}
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={close}
            disabled={isSaving}
            className="rounded-lg border border-stone-300 px-4 py-2 font-medium hover:bg-stone-100 disabled:opacity-60"
          >
            Cancel
          </button>
          {isDelete ? (
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-lg bg-red-700 px-4 py-2 font-medium text-white hover:bg-red-800 disabled:opacity-60"
            >
              {isSaving ? 'Deleting…' : 'Delete gear'}
            </button>
          ) : (
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-lg bg-green-800 px-4 py-2 font-medium text-white hover:bg-green-900 disabled:opacity-60"
            >
              {isSaving ? 'Saving…' : 'Save gear'}
            </button>
          )}
        </div>
      </form>
    </dialog>
  )
}
