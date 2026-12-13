import { useEffect, useRef, useState, type FormEvent } from 'react'
import { createGear, type GearItem } from '../api/gear'

type CreateGearDialogProps = {
  onCreated: (item: GearItem) => void
  onClose: () => void
}

const inputClass = 'mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 focus-visible:outline-2 focus-visible:outline-green-800'

export default function CreateGearDialog({ onCreated, onClose }: CreateGearDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const savingRef = useRef(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')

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

    if (!name || !category) {
      setError('Enter a name and category.')
      return
    }

    savingRef.current = true
    setIsSaving(true)
    setError('')

    let item: GearItem
    try {
      item = await createGear({ ownerId: 0, name, category })
    } catch {
      setError('Couldn’t save your gear. Try again.')
      return
    } finally {
      savingRef.current = false
      setIsSaving(false)
    }

    onCreated(item)
    close()
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="create-gear-title"
      className="m-auto max-h-[calc(100%-2rem)] w-[calc(100%-2rem)] max-w-sm overflow-y-auto rounded-xl bg-white p-5 text-stone-900 shadow-xl backdrop:bg-stone-950/50 sm:p-6"
      onCancel={(event) => {
        event.preventDefault()
        if (!savingRef.current) close()
      }}
    >
      <h2 id="create-gear-title" className="mb-4 text-xl font-bold text-green-950">Add gear</h2>
      <form onSubmit={submit}>
        <fieldset disabled={isSaving} className="space-y-4">
          <label className="block text-sm font-medium">
            Name
            <input name="name" type="text" required className={inputClass} />
          </label>
          <label className="block text-sm font-medium">
            Category
            <input name="category" type="text" required className={inputClass} />
          </label>
        </fieldset>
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
          <button
            type="submit"
            disabled={isSaving}
            className="rounded-lg bg-green-800 px-4 py-2 font-medium text-white hover:bg-green-900 disabled:opacity-60"
          >
            {isSaving ? 'Saving…' : 'Save gear'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
