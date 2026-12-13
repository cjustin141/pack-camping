import { useRef, useState, type FormEvent } from 'react'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createGear, deleteGear, updateGear, type GearItem } from '../api/gear'

export type GearAction =
  | { type: 'create' }
  | { type: 'edit' | 'delete'; item: GearItem }

type GearDialogProps = {
  action: GearAction
  onSaved: (item: GearItem) => void
  onDeleted: (id: number) => void
  onClose: () => void
  onCloseAutoFocus: (event: Event) => void
}

export default function GearDialog({ action, onSaved, onDeleted, onClose, onCloseAutoFocus }: GearDialogProps) {
  const savingRef = useRef(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const isDelete = action.type === 'delete'
  const existingItem = action.type === 'create' ? undefined : action.item

  function handleOpenChange(open: boolean) {
    if (!open && !savingRef.current) onClose()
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
        onDeleted(action.item.id)
      } else if (action.type === 'edit') {
        const item = { ...action.item, name, category }
        await updateGear(item)
        onSaved(item)
      } else {
        const item = await createGear({ ownerId: 0, name, category })
        onSaved(item)
      }
      onClose()
    } catch {
      setError(isDelete ? 'Couldn’t delete your gear. Try again.' : 'Couldn’t save your gear. Try again.')
    } finally {
      savingRef.current = false
      setIsSaving(false)
    }
  }

  const errorMessage = error && <p role="alert" className="text-sm text-destructive">{error}</p>

  if (action.type === 'delete') {
    return (
      <AlertDialog open onOpenChange={handleOpenChange}>
        <AlertDialogContent
          onCloseAutoFocus={onCloseAutoFocus}
          className="max-h-[calc(100%-2rem)] overflow-y-auto sm:max-w-sm"
        >
          <AlertDialogHeader>
            <AlertDialogTitle>Delete gear</AlertDialogTitle>
            <AlertDialogDescription className="wrap-anywhere">
              Delete <strong>{action.item.name}</strong> from your gear list?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <form onSubmit={submit} className="grid gap-4">
            {errorMessage}
            <AlertDialogFooter>
              <AlertDialogCancel type="button" disabled={isSaving}>Cancel</AlertDialogCancel>
              <Button type="submit" variant="destructive" disabled={isSaving}>
                {isSaving ? 'Deleting…' : 'Delete gear'}
              </Button>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>
    )
  }

  return (
    <Dialog open onOpenChange={handleOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        showCloseButton={false}
        onCloseAutoFocus={onCloseAutoFocus}
        onInteractOutside={(event) => event.preventDefault()}
        className="max-h-[calc(100%-2rem)] overflow-y-auto sm:max-w-sm"
      >
        <DialogHeader>
          <DialogTitle>{action.type === 'create' ? 'Add gear' : 'Edit gear'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          <fieldset disabled={isSaving} className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="gear-name">Name</Label>
              <Input id="gear-name" name="name" type="text" required defaultValue={existingItem?.name} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="gear-category">Category</Label>
              <Input id="gear-category" name="category" type="text" required defaultValue={existingItem?.category} />
            </div>
          </fieldset>
          {errorMessage}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={isSaving} onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving}>{isSaving ? 'Saving…' : 'Save gear'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
