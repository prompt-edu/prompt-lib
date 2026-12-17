// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Save, Trash2 } from 'lucide-react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { Button, type ButtonStatus, buttonVariants } from './button'

const statuses: ButtonStatus[] = ['idle', 'pending', 'success', 'error']

const SaveButton = (props: { status?: ButtonStatus; successLabel?: string; errorLabel?: string }) => (
  <Button {...props}>
    <Save />
    Save
  </Button>
)

// Mounts on idle and then moves to the status, the way a mutation delivers it.
const renderIn = (status: ButtonStatus, ui: (status: ButtonStatus) => React.ReactElement) => {
  const view = render(ui('idle'))
  view.rerender(ui(status))
  return view
}

const layers = (button: HTMLElement) => [...button.querySelectorAll(':scope > span > span')]
const visibleLayers = (button: HTMLElement) =>
  layers(button).filter((layer) => !layer.classList.contains('invisible'))

describe('Button status', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it('renders like before when no status is given', () => {
    const { container } = render(<SaveButton />)
    expect(container.children).toHaveLength(1)
    expect(document.querySelector('[aria-live]')).toBeNull()
    const button = screen.getByRole('button')
    expect(button.hasAttribute('aria-busy')).toBe(false)
    expect(button.querySelector('svg[data-button-status]')).toBeNull()
    expect(layers(button)).toHaveLength(0)
  })

  it('renders the same content in every state, so the width never changes', () => {
    const contents = statuses.map((status) => {
      const { unmount } = renderIn(status, (current) => <SaveButton status={current} />)
      const button = screen.getByRole('button')
      expect(layers(button)).toHaveLength(3)
      expect(visibleLayers(button)).toHaveLength(1)
      const text = layers(button).map((layer) => layer.textContent)
      unmount()
      return text
    })
    for (const text of contents) expect(text).toEqual(['Save', 'Done', 'Retry'])
  })

  it('blocks clicks but keeps the focus while pending', () => {
    const onClick = vi.fn()
    render(
      <Button status='pending' onClick={onClick}>
        <Save />
        Save
      </Button>,
    )
    const button = screen.getByRole('button', { name: 'Save' })
    button.focus()
    expect(button).toHaveProperty('disabled', false)
    expect(document.activeElement).toBe(button)
    expect(button.getAttribute('aria-disabled')).toBe('true')
    expect(button.getAttribute('aria-busy')).toBe('true')
    fireEvent.click(button)
    expect(onClick).not.toHaveBeenCalled()
  })

  it('keeps a pending click away from a clickable row around it', () => {
    const onRowClick = vi.fn()
    const row = (status: ButtonStatus) => (
      // biome-ignore lint/a11y/noStaticElementInteractions: stands in for a clickable table row
      // biome-ignore lint/a11y/useKeyWithClickEvents: only the click matters here
      <div onClick={onRowClick}>
        <SaveButton status={status} />
      </div>
    )
    const { rerender } = render(row('pending'))
    const button = screen.getByRole('button')
    // The click has to reach the button, or it lands on the row behind it.
    expect(button.classList.contains('pointer-events-none')).toBe(false)
    fireEvent.click(button)
    expect(onRowClick).not.toHaveBeenCalled()

    rerender(row('idle'))
    fireEvent.click(button)
    expect(onRowClick).toHaveBeenCalledOnce()
  })

  it('puts the announcement in front of the button, so a last button stays the last child', () => {
    const { container } = render(<SaveButton status='idle' />)
    expect(container.children).toHaveLength(2)
    expect(container.firstElementChild?.getAttribute('aria-live')).toBe('polite')
    expect(container.lastElementChild).toBe(screen.getByRole('button'))
  })

  it('fills the button and hands its gap and alignment on to the content', () => {
    render(<SaveButton status='idle' />)
    const grid = screen.getByRole('button').firstElementChild
    const [main, ...results] = layers(screen.getByRole('button'))
    for (const element of [grid, main]) {
      expect(element?.className).toContain('[gap:inherit]')
      expect(element?.className).toContain('[justify-content:inherit]')
    }
    // One full-width column, or a centered grid would shrink to its content again.
    expect(grid?.className).toContain('grow grid-cols-[1fr]')
    // Check and label stay together, whatever alignment the caller gives the button.
    for (const result of results) expect(result.className).toContain('justify-center gap-2')
  })

  it('swaps only the leading icon for the spinner', () => {
    render(<SaveButton status='pending' />)
    const [main] = layers(screen.getByRole('button'))
    const spinner = main.querySelector('svg[data-button-status]')
    expect(spinner?.classList.contains('hidden')).toBe(false)
    expect(spinner?.nextElementSibling?.tagName.toLowerCase()).toBe('svg')
    expect(main.className).toContain('[&>svg[data-button-status]+svg]:hidden')
  })

  it('passes clicks through when not pending', () => {
    const onClick = vi.fn()
    render(
      <Button status='error' onClick={onClick}>
        Save
      </Button>,
    )
    fireEvent.click(screen.getByRole('button'))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('keeps room for the spinner when the content has no icon', () => {
    const { rerender } = render(<Button status='idle'>Submit</Button>)
    const [main] = layers(screen.getByRole('button'))
    expect(main.className).toContain('[&:not(:has(>svg:not([data-button-status])))]:px-3')
    rerender(<Button status='pending'>Submit</Button>)
    expect(main.className).not.toContain('px-3')
  })

  it('shows the success label for 2 s, then the idle content again', () => {
    const { rerender } = render(<SaveButton status='idle' />)
    rerender(<SaveButton status='success' />)
    expect(screen.getByRole('button', { name: 'Done' })).toBeDefined()
    expect(screen.getByText('Done', { selector: '[aria-live]' })).toBeDefined()

    act(() => vi.advanceTimersByTime(2000))
    expect(screen.getByRole('button', { name: 'Save' })).toBeDefined()
    expect(document.querySelector('[aria-live]')?.textContent).toBe('')
  })

  it('does not replay a success it mounts with', () => {
    const { rerender } = render(<SaveButton status='success' />)
    expect(screen.getByRole('button', { name: 'Save' })).toBeDefined()
    expect(document.querySelector('[aria-live]')?.textContent).toBe('')

    // The next success is its own and shows.
    rerender(<SaveButton status='pending' />)
    rerender(<SaveButton status='success' />)
    expect(screen.getByRole('button', { name: 'Done' })).toBeDefined()
  })

  it('keeps the error until the status changes and looks destructive', () => {
    const { rerender } = render(<SaveButton status='error' />)
    act(() => vi.advanceTimersByTime(5000))
    // The button keeps naming an action; the live region says what happened.
    const button = screen.getByRole('button', { name: 'Retry' })
    expect(screen.getByText('Failed', { selector: '[aria-live]' })).toBeDefined()
    expect(button.className).toContain('bg-destructive')
    expect(button.hasAttribute('aria-disabled')).toBe(false)

    rerender(<SaveButton status='pending' />)
    expect(screen.getByRole('button', { name: 'Save' }).getAttribute('aria-disabled')).toBe('true')
  })

  it('keeps the border of an outline button on error', () => {
    render(
      <Button variant='outline' status='error'>
        Save
      </Button>,
    )
    expect(screen.getByRole('button').className).toMatch(/\bborder\b.*border-destructive/)
  })

  it('turns solid variants solid red on error and gives quiet ones red text', () => {
    const classesOf = (variant: 'default' | 'brand' | 'destructive' | 'outline' | 'ghost' | 'ghost-destructive' | 'link') => {
      const { unmount } = render(
        <Button variant={variant} status='error'>
          Save
        </Button>,
      )
      const classes = [...screen.getByRole('button').classList]
      unmount()
      return classes
    }
    for (const variant of ['default', 'brand', 'destructive'] as const) {
      const classes = classesOf(variant)
      expect(classes).toContain('bg-destructive')
      expect(classes).toContain('text-destructive-foreground')
      // The colors of the variant itself are gone, not just overridden by source order.
      expect(classes).not.toContain('bg-primary')
      expect(classes).not.toContain('bg-brand')
    }
    for (const variant of ['outline', 'ghost', 'ghost-destructive', 'link'] as const) {
      const classes = classesOf(variant)
      expect(classes).toContain('text-destructive-text')
      expect(classes).not.toContain('bg-destructive')
    }
    expect(classesOf('outline')).not.toContain('border-input')
  })

  it('has no error colors in the other states', () => {
    for (const status of ['idle', 'pending', 'success'] as const) {
      const { unmount } = renderIn(status, (current) => (
        <Button variant='ghost' status={current}>
          Save
        </Button>
      ))
      expect(screen.getByRole('button').className).not.toContain('destructive')
      unmount()
    }
  })

  it('shows only icons on icon-only sizes', () => {
    renderIn('success', (status) => (
      <Button size='icon' aria-label='Delete' status={status}>
        <Trash2 />
      </Button>
    ))
    const button = screen.getByRole('button', { name: 'Delete' })
    expect(layers(button).map((layer) => layer.textContent)).toEqual(['', '', ''])
    expect(screen.getByText('Done', { selector: '[aria-live]' })).toBeDefined()
  })

  it('keeps the sr-only name of an icon-only button in every state', () => {
    for (const status of statuses) {
      renderIn(status, (current) => (
        <Button size='icon' status={current}>
          <Trash2 />
          <span className='sr-only'>Delete</span>
        </Button>
      ))
      const button = screen.getByRole('button', { name: 'Delete' })
      // Only the current state shows, whatever the content is.
      expect(visibleLayers(button)).toHaveLength(1)
      cleanup()
    }
  })

  it('uses custom labels', () => {
    const { rerender } = renderIn('success', (status) => (
      <SaveButton status={status} successLabel='Sent' errorLabel='Not sent' />
    ))
    expect(screen.getByRole('button', { name: 'Sent' })).toBeDefined()
    rerender(<SaveButton status='error' successLabel='Sent' errorLabel='Not sent' />)
    expect(screen.getByRole('button', { name: 'Not sent' })).toBeDefined()
  })

  it('ignores status with asChild', () => {
    const { container } = render(
      <Button asChild status='pending'>
        <a href='/x'>Open</a>
      </Button>,
    )
    expect(container.children).toHaveLength(1)
    const link = screen.getByRole('link', { name: 'Open' })
    expect(link.querySelector('svg')).toBeNull()
  })
})

describe('buttonVariants', () => {
  it('has the PROMPT variants', () => {
    expect(buttonVariants({ variant: 'ghost-destructive' })).toContain('hover:text-destructive-text')
    expect(buttonVariants({ variant: 'brand' })).toContain('bg-brand')
  })
})
