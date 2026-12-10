import { AlertTriangle } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button, type ButtonStatus } from '@/components/ui/button'

interface DeleteConfirmationProps {
  isOpen: boolean
  setOpen: (value: boolean) => void
  deleteMessage: string
  customWarning?: string
  onClick: (value: boolean) => void // returns true for delete, false for not delete
  /**
   * Status of the delete mutation. With it, the dialog stays open while deleting, shows the result
   * on the Delete button and closes on success. Without it, the dialog closes right away.
   * A pending delete blocks Delete even when this dialog did not start it, such as one mutation
   * serving every row, but only a delete started here shows its result and closes the dialog.
   */
  status?: ButtonStatus
}

/** Asks before a persistent delete. The Delete button is the dialog's only destructive action. */
export const DeleteConfirmation = ({
  isOpen,
  setOpen,
  deleteMessage,
  customWarning,
  onClick,
  status,
}: DeleteConfirmationProps) => {
  // TanStack Query hands the new status to React a tick after mutate(), so right after the click
  // `status` still holds the result of the earlier delete. Only a status that changed after the
  // click belongs to this delete.
  // shortcut: a delete that ends like the earlier one without a pending render in between (only
  // without a network call) stays unnoticed, switch to the mutation's submittedAt if that matters.
  const [run, setRun] = useState<'idle' | 'clicked' | 'running'>('idle')
  const statusAtClick = useRef(status)

  useEffect(() => {
    if (isOpen) setRun('idle')
  }, [isOpen])

  useEffect(() => {
    if (run === 'clicked' && status !== statusAtClick.current) setRun('running')
    if (run === 'running' && status === 'success') {
      setRun('idle')
      setOpen(false)
    }
  }, [run, status, setOpen])

  const cancel = () => {
    setOpen(false)
    onClick(false)
  }

  const confirm = () => {
    if (status === undefined) setOpen(false)
    else {
      statusAtClick.current = status
      setRun('clicked')
    }
    onClick(true)
  }

  return (
    <AlertDialog open={isOpen} onOpenChange={setOpen}>
      <AlertDialogContent className='sm:max-w-[425px]'>
        <AlertDialogHeader>
          {/* #dc2626 as text on a dark background has only 3.9:1, hence red-400 there. */}
          <AlertDialogTitle className='flex items-center gap-2 text-destructive dark:text-red-400'>
            <AlertTriangle className='h-5 w-5' />
            Confirm Deletion
          </AlertDialogTitle>
          <AlertDialogDescription className='text-base'>{deleteMessage}</AlertDialogDescription>
        </AlertDialogHeader>
        <div className='mt-4 rounded-md bg-muted p-4 text-sm text-muted-foreground'>
          {customWarning
            ? customWarning
            : 'This action cannot be undone and may result in data deletion.'}
        </div>
        <AlertDialogFooter className='mt-6 flex-col-reverse sm:flex-row'>
          <AlertDialogCancel onClick={cancel} className='mt-3 sm:mt-0'>
            Cancel
          </AlertDialogCancel>
          <Button
            variant='destructive'
            // A pending delete is never stale: it blocks Delete even if another dialog started it.
            status={
              status === undefined
                ? undefined
                : run === 'running' || status === 'pending'
                  ? status
                  : 'idle'
            }
            successLabel='Deleted'
            onClick={confirm}
          >
            Delete
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
