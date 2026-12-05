import { AlertTriangle } from 'lucide-react'
import { useEffect, useState } from 'react'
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
  // Only a click in this dialog may show a status, not one left over from an earlier delete.
  const [confirmed, setConfirmed] = useState(false)

  useEffect(() => {
    if (isOpen) setConfirmed(false)
  }, [isOpen])

  useEffect(() => {
    if (confirmed && status === 'success') {
      setConfirmed(false)
      setOpen(false)
    }
  }, [confirmed, status, setOpen])

  const cancel = () => {
    setOpen(false)
    onClick(false)
  }

  const confirm = () => {
    if (status === undefined) setOpen(false)
    else setConfirmed(true)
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
            status={status === undefined ? undefined : confirmed ? status : 'idle'}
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
