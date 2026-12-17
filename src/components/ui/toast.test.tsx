// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { Toast, ToastClose, ToastProvider, ToastTitle, ToastViewport } from './toast'

const renderToast = (variant?: 'default' | 'destructive') =>
  render(
    <ToastProvider>
      <Toast open variant={variant}>
        <ToastTitle>Could not save</ToastTitle>
        <ToastClose />
      </Toast>
      <ToastViewport />
    </ToastProvider>,
  )

describe('Toast', () => {
  afterEach(cleanup)

  it('names its close button and shows it without hover', () => {
    renderToast()
    const close = screen.getByRole('button', { name: 'Close' })
    expect(close.className).not.toContain('opacity-0')
  })

  it('keeps an error toast light with a red title', () => {
    renderToast('destructive')
    const title = screen.getByText('Could not save')
    const classes = [...(title.closest('li')?.classList ?? [])]
    expect(classes).toContain('bg-background')
    expect(classes).not.toContain('bg-destructive')
    expect(title.className).toContain(
      'group-[.destructive]:text-destructive-text',
    )
  })
})
