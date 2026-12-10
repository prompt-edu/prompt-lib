import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { Check, CircleAlert, Loader2 } from 'lucide-react'
import * as React from 'react'

import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/90',
        destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
        outline: 'border border-input bg-background hover:bg-accent hover:text-accent-foreground',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
        ghost: 'hover:bg-accent hover:text-accent-foreground',
        // #dc2626 as text on a dark background has only 3.9:1, hence red-400 there.
        'ghost-destructive':
          'hover:bg-destructive/10 hover:text-destructive dark:hover:text-red-400',
        brand: 'bg-brand text-brand-foreground hover:bg-brand/90',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-10 px-4 py-2',
        // PROMPT uses default and icon only; sm and lg stay for older callers.
        sm: 'h-9 rounded-md px-3',
        lg: 'h-11 rounded-md px-8',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

/** Same values as TanStack Query's `MutationStatus`, so `status={mutation.status}` just works. */
type ButtonStatus = 'idle' | 'pending' | 'success' | 'error'

const SUCCESS_DURATION_MS = 2000

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
  /**
   * Feedback for the action this button starts, usually `mutation.status`. Pass it from the first
   * render on (`'idle'` is fine): the button reserves the width of its widest state.
   * `pending` blocks clicks and shows a spinner, `success` shows `successLabel` for 2 s,
   * `error` shows `errorLabel` in red until the status changes. Ignored with `asChild`.
   */
  status?: ButtonStatus
  /** Shown on `success`. Defaults to "Done", which fits every action. */
  successLabel?: string
  /** Shown on `error`, names what a click does. Defaults to "Retry". */
  errorLabel?: string
}

// Success falls back to idle after a while, error stays until the caller changes the status.
function useShownStatus(status: ButtonStatus): ButtonStatus {
  const [successExpired, setSuccessExpired] = React.useState(false)

  React.useEffect(() => {
    setSuccessExpired(false)
    if (status !== 'success') return
    const timer = setTimeout(() => setSuccessExpired(true), SUCCESS_DURATION_MS)
    return () => clearTimeout(timer)
  }, [status])

  return status === 'success' && successExpired ? 'idle' : status
}

/**
 * The PROMPT button. Pick `variant` from the action (see the README table) and keep the default
 * size, or `size='icon'` for an icon-only button. Put one icon as a direct child in front of the
 * text, and pass `status={mutation.status}` for async actions.
 */
const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      asChild = false,
      status,
      successLabel = 'Done',
      errorLabel = 'Retry',
      children,
      ...props
    },
    ref,
  ) => {
    const shown = useShownStatus(status ?? 'idle')

    if (asChild) {
      return (
        <Slot className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props}>
          {children}
        </Slot>
      )
    }

    if (status === undefined) {
      return (
        <button className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props}>
          {children}
        </button>
      )
    }

    const iconOnly = size === 'icon'
    const pending = shown === 'pending'
    const settled = shown === 'success' || shown === 'error'
    const layer = 'col-start-1 row-start-1 inline-flex items-center justify-center gap-2'

    // All states share one grid cell and only the current one is visible, so the button always
    // has the width of its widest state and never jumps. The spinner takes the place of the first
    // icon; without an icon of its own, the content keeps 12 px on each side free for it.
    // Pending uses aria-disabled instead of disabled, because a disabled button drops the focus.
    const button = (
      <button
        className={cn(
          buttonVariants({ variant: shown === 'error' ? 'destructive' : variant, size, className }),
          shown === 'error' && variant === 'outline' && 'border border-destructive',
          pending && 'pointer-events-none opacity-50',
        )}
        ref={ref}
        {...props}
        aria-disabled={pending || props['aria-disabled']}
        aria-busy={pending || props['aria-busy']}
        onClick={(event) => {
          if (pending) {
            event.preventDefault()
            return
          }
          props.onClick?.(event)
        }}
      >
        <span className='grid'>
          {/* A visible child shows in a hidden parent, so icon-only keeps its sr-only name. */}
          <span
            aria-hidden={(settled && !iconOnly) || undefined}
            className={cn(
              layer,
              settled && (iconOnly ? 'invisible [&_.sr-only]:visible' : 'invisible'),
              pending
                ? '[&>svg[data-button-status]+svg]:hidden'
                : '[&:not(:has(>svg:not([data-button-status])))]:px-3',
            )}
          >
            <Loader2
              data-button-status=''
              aria-hidden='true'
              className={cn('animate-spin', !pending && 'hidden')}
            />
            {children}
          </span>
          <span
            aria-hidden={shown !== 'success' || undefined}
            className={cn(layer, shown !== 'success' && 'invisible')}
          >
            <Check aria-hidden='true' />
            {!iconOnly && successLabel}
          </span>
          <span
            aria-hidden={shown !== 'error' || undefined}
            className={cn(layer, shown !== 'error' && 'invisible')}
          >
            <CircleAlert aria-hidden='true' />
            {!iconOnly && errorLabel}
          </span>
        </span>
      </button>
    )

    return (
      <>
        {button}
        {/* The button names the action, the announcement says what happened. */}
        <span aria-live='polite' className='sr-only'>
          {shown === 'success' ? successLabel : shown === 'error' ? 'Failed' : ''}
        </span>
      </>
    )
  },
)
Button.displayName = 'Button'

export type { ButtonStatus }
export { Button, buttonVariants }
