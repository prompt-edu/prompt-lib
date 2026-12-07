// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DeleteConfirmation } from './DeleteConfirmationDialog'
import type { ButtonStatus } from './ui/button'

const setup = (status?: ButtonStatus) => {
  const setOpen = vi.fn()
  const onClick = vi.fn()
  const view = render(
    <DeleteConfirmation
      isOpen
      setOpen={setOpen}
      deleteMessage='Delete this team?'
      onClick={onClick}
      status={status}
    />,
  )
  const rerender = (next: ButtonStatus, isOpen = true) =>
    view.rerender(
      <DeleteConfirmation
        isOpen={isOpen}
        setOpen={setOpen}
        deleteMessage='Delete this team?'
        onClick={onClick}
        status={next}
      />,
    )
  return { setOpen, onClick, rerender }
}

describe('DeleteConfirmation', () => {
  afterEach(cleanup)

  it('closes right away without a status', () => {
    const { setOpen, onClick } = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(onClick).toHaveBeenCalledWith(true)
    expect(setOpen).toHaveBeenCalledWith(false)
  })

  it('stays open while deleting and closes on success', () => {
    const { setOpen, onClick, rerender } = setup('idle')
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(onClick).toHaveBeenCalledWith(true)
    expect(setOpen).not.toHaveBeenCalled()

    rerender('pending')
    expect(screen.getByRole('button', { name: 'Delete' }).getAttribute('aria-busy')).toBe('true')

    rerender('success')
    expect(setOpen).toHaveBeenCalledWith(false)
  })

  it('shows a failed delete on the button and stays open', () => {
    const { setOpen, rerender } = setup('idle')
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    rerender('error')
    expect(screen.getByRole('button', { name: 'Failed' })).toBeDefined()
    expect(setOpen).not.toHaveBeenCalled()
  })

  it('ignores a status left over from an earlier delete', () => {
    const { setOpen } = setup('success')
    expect(screen.getByRole('button', { name: 'Delete' })).toBeDefined()
    expect(setOpen).not.toHaveBeenCalled()
  })

  // TanStack Query hands the new status to React a tick after mutate(), so the click renders
  // with the old one.
  it('waits for the new delete when an earlier one succeeded', () => {
    const { setOpen, rerender } = setup('success')
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(screen.getByRole('button', { name: 'Delete' })).toBeDefined()
    expect(setOpen).not.toHaveBeenCalled()

    rerender('pending')
    rerender('success')
    expect(setOpen).toHaveBeenCalledWith(false)
  })

  it('closes on a success that arrives without a pending render', () => {
    const { setOpen, rerender } = setup('idle')
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    rerender('success')
    expect(setOpen).toHaveBeenCalledWith(false)
  })

  const cancelAndReopen = (rerender: (next: ButtonStatus, isOpen?: boolean) => void) => {
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    rerender('pending')
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    rerender('pending', false)
    rerender('pending')
  }

  it('shows a failure of a delete that still ran when the dialog was reopened', () => {
    const { rerender } = setup('idle')
    cancelAndReopen(rerender)
    expect(screen.getByRole('button', { name: 'Delete' }).getAttribute('aria-busy')).toBe('true')
    rerender('error')
    expect(screen.getByRole('button', { name: 'Failed' })).toBeDefined()
  })

  it('closes on success of a delete that still ran when the dialog was reopened', () => {
    const { setOpen, rerender } = setup('idle')
    cancelAndReopen(rerender)
    setOpen.mockClear()
    rerender('success')
    expect(setOpen).toHaveBeenCalledWith(false)
  })

  it('cancels', () => {
    const { setOpen, onClick } = setup('idle')
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onClick).toHaveBeenCalledWith(false)
    expect(setOpen).toHaveBeenCalledWith(false)
  })
})
