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
        // The dark destructive token is too dark on a dark background, hence red-400 there.
        'ghost-destructive':
          'hover:bg-destructive/10 hover:text-destructive dark:hover:text-red-400',
        brand: 'bg-brand text-brand-foreground hover:bg-brand/90',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-9 rounded-md px-3',
        lg: 'h-11 rounded-md px-8',
        icon: 'h-10 w-10',
        'icon-sm': 'h-9 w-9',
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
   * Feedback for the action this button starts, usually `mutation.status`.
   * `pending` disables the button and shows a spinner, `success` shows `successLabel` for 2 s,
   * `error` shows `errorLabel` in red until the status changes. Ignored with `asChild`.
   */
  status?: ButtonStatus
  /** Shown on `success`. Defaults to "Saved". */
  successLabel?: string
  /** Shown on `error`. Defaults to "Failed". */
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

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      asChild = false,
      status,
      successLabel = 'Saved',
      errorLabel = 'Failed',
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

    let content = children
    if (shown === 'pending') {
      content = (
        <>
          <Loader2 data-button-status='' className='animate-spin' aria-hidden='true' />
          {children}
        </>
      )
    } else if (shown === 'success' || shown === 'error') {
      const Icon = shown === 'success' ? Check : CircleAlert
      // The idle content stays in the same grid cell, invisible, so the button never shrinks.
      content = (
        <span className='grid [&>*]:col-start-1 [&>*]:row-start-1'>
          <span aria-hidden='true' className='invisible inline-flex items-center justify-center gap-2'>
            {children}
          </span>
          <span className='inline-flex items-center justify-center gap-2'>
            <Icon aria-hidden='true' />
            {shown === 'success' ? successLabel : errorLabel}
          </span>
        </span>
      )
    }

    const button = (
      <button
        className={cn(
          buttonVariants({ variant: shown === 'error' ? 'destructive' : variant, size, className }),
          shown === 'pending' && '[&>svg:not([data-button-status])]:hidden',
        )}
        ref={ref}
        {...props}
        disabled={props.disabled || shown === 'pending'}
        aria-busy={shown === 'pending' || props['aria-busy']}
      >
        {content}
      </button>
    )

    if (status === undefined) return button

    return (
      <>
        {button}
        <span aria-live='polite' className='sr-only'>
          {shown === 'success' ? successLabel : shown === 'error' ? errorLabel : ''}
        </span>
      </>
    )
  },
)
Button.displayName = 'Button'

export type { ButtonStatus }
export { Button, buttonVariants }
