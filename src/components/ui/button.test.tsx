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
    const button = screen.getByRole('button')
    expect(button.hasAttribute('aria-busy')).toBe(false)
    expect(button.querySelector('svg[data-button-status]')).toBeNull()
    expect(layers(button)).toHaveLength(0)
  })

  it('renders the same content in every state, so the width never changes', () => {
    const contents = statuses.map((status) => {
      const { unmount } = render(<SaveButton status={status} />)
      const button = screen.getByRole('button')
      expect(layers(button)).toHaveLength(3)
      expect(visibleLayers(button)).toHaveLength(1)
      const text = layers(button).map((layer) => layer.textContent)
      unmount()
      return text
    })
    for (const text of contents) expect(text).toEqual(['Save', 'Saved', 'Retry'])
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
    expect(screen.getByRole('button', { name: 'Saved' })).toBeDefined()
    expect(screen.getByText('Saved', { selector: '[aria-live]' })).toBeDefined()

    act(() => vi.advanceTimersByTime(2000))
    expect(screen.getByRole('button', { name: 'Save' })).toBeDefined()
    expect(document.querySelector('[aria-live]')?.textContent).toBe('')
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

  it('shows only icons on icon-only sizes', () => {
    render(
      <Button size='icon-sm' aria-label='Delete' status='success'>
        <Trash2 />
      </Button>,
    )
    const button = screen.getByRole('button', { name: 'Delete' })
    expect(layers(button).map((layer) => layer.textContent)).toEqual(['', '', ''])
    expect(screen.getByText('Saved', { selector: '[aria-live]' })).toBeDefined()
  })

  it('keeps the sr-only name of an icon-only button in every state', () => {
    for (const status of statuses) {
      render(
        <Button size='icon-sm' status={status}>
          <Trash2 />
          <span className='sr-only'>Delete</span>
        </Button>,
      )
      const button = screen.getByRole('button', { name: 'Delete' })
      // Only the current state shows, whatever the content is.
      expect(visibleLayers(button)).toHaveLength(1)
      cleanup()
    }
  })

  it('uses custom labels', () => {
    const { rerender } = render(<SaveButton status='success' successLabel='Sent' errorLabel='Not sent' />)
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
  it('has the PROMPT variants and sizes', () => {
    expect(buttonVariants({ variant: 'ghost-destructive' })).toContain('hover:text-destructive')
    expect(buttonVariants({ variant: 'brand' })).toContain('bg-brand')
    expect(buttonVariants({ size: 'icon-sm' })).toContain('h-9 w-9')
  })
})
