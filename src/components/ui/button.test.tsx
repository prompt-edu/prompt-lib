// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react'
import { Save } from 'lucide-react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { Button, type ButtonStatus, buttonVariants } from './button'

const renderSave = (status?: ButtonStatus, labels?: { successLabel?: string; errorLabel?: string }) =>
  render(
    <Button status={status} {...labels}>
      <Save data-testid='save-icon' />
      Save
    </Button>,
  )

describe('Button status', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it('renders like before when no status is given', () => {
    const { container } = renderSave()
    expect(container.children).toHaveLength(1)
    expect(screen.getByRole('button').hasAttribute('aria-busy')).toBe(false)
  })

  it('disables the button and shows a spinner while pending', () => {
    renderSave('pending')
    const button = screen.getByRole('button')
    expect(button).toHaveProperty('disabled', true)
    expect(button.getAttribute('aria-busy')).toBe('true')
    expect(button.querySelector('svg[data-button-status]')).not.toBeNull()
    expect(button.className).toContain('[&>svg:not([data-button-status])]:hidden')
    expect(button.textContent).toBe('Save')
  })

  it('shows the success label for 2 s, then the idle content again', () => {
    const { rerender } = renderSave('idle')
    rerender(
      <Button status='success'>
        <Save />
        Save
      </Button>,
    )
    expect(screen.getByRole('button', { name: 'Saved' })).toBeDefined()
    expect(screen.getByText('Saved', { selector: '[aria-live]' })).toBeDefined()

    act(() => vi.advanceTimersByTime(2000))
    expect(screen.getByRole('button', { name: 'Save' })).toBeDefined()
    expect(document.querySelector('[aria-live]')?.textContent).toBe('')
  })

  it('keeps the error until the status changes and looks destructive', () => {
    const { rerender } = renderSave('error')
    act(() => vi.advanceTimersByTime(5000))
    const button = screen.getByRole('button', { name: 'Failed' })
    expect(button.className).toContain('bg-destructive')
    expect(button).toHaveProperty('disabled', false)

    rerender(
      <Button status='pending'>
        <Save />
        Save
      </Button>,
    )
    expect(screen.getByRole('button', { name: 'Save' })).toHaveProperty('disabled', true)
  })

  it('keeps the idle content in the layout so the button does not shrink', () => {
    renderSave('success')
    const hidden = screen.getByRole('button').querySelector('[aria-hidden="true"].invisible')
    expect(hidden?.textContent).toBe('Save')
  })

  it('uses custom labels', () => {
    const { rerender } = renderSave('success', { successLabel: 'Sent', errorLabel: 'Not sent' })
    expect(screen.getByRole('button', { name: 'Sent' })).toBeDefined()
    rerender(
      <Button status='error' errorLabel='Not sent'>
        Send
      </Button>,
    )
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
