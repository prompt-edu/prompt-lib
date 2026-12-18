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
        // Deprecated: use outline. The plugin reports every use.
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
        ghost: 'hover:bg-accent hover:text-accent-foreground',
        // destructive-text, not destructive: #dc2626 as text has 4.1:1 on the hover background and
        // 3.9:1 in dark mode.
        'ghost-destructive': 'hover:bg-destructive/10 hover:text-destructive-text',
        brand: 'bg-brand text-brand-foreground hover:bg-brand/90',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-10 px-4 py-2',
        // Deprecated: sm and lg. PROMPT has one height, the plugin reports every use.
        sm: 'h-9 rounded-md px-3',
        lg: 'h-11 rounded-md px-8',
        icon: 'h-10 w-10',
      },
      status: {
        idle: '',
        // No pointer-events-none: the click would land on whatever is behind, such as the row.
        pending: 'opacity-50',
        success: '',
        error: '',
      },
    },
    // An error keeps the weight of the button: solid variants turn solid red, quiet ones get red
    // text, so a link in a sentence or a ghost button in a row does not become a red block.
    compoundVariants: [
      {
        status: 'error',
        variant: ['default', 'destructive', 'secondary', 'brand'],
        class: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
      },
      {
        status: 'error',
        variant: 'outline',
        class:
          'border-destructive text-destructive-text hover:bg-destructive/10 hover:text-destructive-text',
      },
      {
        status: 'error',
        variant: ['ghost', 'ghost-destructive'],
        class: 'text-destructive-text hover:bg-destructive/10 hover:text-destructive-text',
      },
      { status: 'error', variant: 'link', class: 'text-destructive-text' },
    ],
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
    Omit<VariantProps<typeof buttonVariants>, 'status'> {
  asChild?: boolean
  /**
   * Feedback for the action this button starts, usually `mutation.status`. Pass it from the first
   * render on (`'idle'` is fine): the button reserves the width of its widest state.
   * `pending` blocks clicks and shows a spinner, `success` shows `successLabel` for 2 s,
   * `error` shows `errorLabel` in red until the status changes: a red surface on solid variants,
   * red text on `outline`, `ghost`, `ghost-destructive` and `link`. Ignored with `asChild`.
   * A button that mounts with `success` shows its idle content: it never saw that action.
   */
  status?: ButtonStatus
  /**
   * Shown on `success`. Defaults to "Done", which fits every action. Keep it to one short word:
   * the button is as wide as its longest label from the start. A longer message goes in a toast.
   */
  successLabel?: string
  /** Shown on `error`, names what a click does. Defaults to "Retry". One short word as well. */
  errorLabel?: string
}

// Success falls back to idle after a while, error stays until the caller changes the status.
// A success the button mounts with is an old result (a tab or a row that shows again), so it
// starts expired.
function useShownStatus(status: ButtonStatus): ButtonStatus {
  const [successExpired, setSuccessExpired] = React.useState(status === 'success')

  React.useEffect(() => {
    if (status !== 'success') {
      setSuccessExpired(false)
      return
    }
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
    const layer = 'col-start-1 row-start-1 flex items-center'
    // The result stays centered with its own gap: justify-between would pull icon and label apart.
    const resultLayer = `${layer} justify-center gap-2`

    // All states share one grid cell and only the current one is visible, so the button always
    // has the width of its widest state and never jumps. The spinner takes the place of the first
    // icon; without an icon of its own, the content keeps 12 px on each side free for it.
    // Pending uses aria-disabled instead of disabled, because a disabled button drops the focus.
    // The grid fills the button and hands its gap and alignment on to the content, so `ml-auto`,
    // `justify-between` and `gap-*` work as they do without `status`.
    const button = (
      <button
        className={cn(buttonVariants({ variant, size, status: shown, className }))}
        ref={ref}
        {...props}
        aria-disabled={pending || props['aria-disabled']}
        aria-busy={pending || props['aria-busy']}
        onClick={(event) => {
          if (pending) {
            // The button swallows the click, a clickable row around it must not react either.
            event.preventDefault()
            event.stopPropagation()
            return
          }
          props.onClick?.(event)
        }}
      >
        <span className='grid grow grid-cols-[1fr] [gap:inherit] [justify-content:inherit]'>
          {/* A visible child shows in a hidden parent, so icon-only keeps its sr-only name. */}
          <span
            aria-hidden={(settled && !iconOnly) || undefined}
            className={cn(
              layer,
              '[gap:inherit] [justify-content:inherit]',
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
            className={cn(resultLayer, shown !== 'success' && 'invisible')}
          >
            <Check aria-hidden='true' />
            {!iconOnly && successLabel}
          </span>
          <span
            aria-hidden={shown !== 'error' || undefined}
            className={cn(resultLayer, shown !== 'error' && 'invisible')}
          >
            <CircleAlert aria-hidden='true' />
            {!iconOnly && errorLabel}
          </span>
        </span>
      </button>
    )

    // The announcement comes first: Tailwind 4's space-* and divide-* style every child but the
    // last, so a sibling after the button would give a last button a margin it never had.
    return (
      <>
        {/* The button names the action, the announcement says what happened. */}
        <span aria-live='polite' className='sr-only'>
          {shown === 'success' ? successLabel : shown === 'error' ? 'Failed' : ''}
        </span>
        {button}
      </>
    )
  },
)
Button.displayName = 'Button'

export type { ButtonStatus }
export { Button, buttonVariants }
