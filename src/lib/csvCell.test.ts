import { describe, expect, it } from 'vitest'
import { csvCell } from './csvCell'

describe('csvCell', () => {
  it('quotes plain text', () => {
    expect(csvCell('Alice')).toBe('"Alice"')
  })

  it('doubles inner quotes', () => {
    expect(csvCell('say "hi"')).toBe('"say ""hi"""')
  })

  it('keeps numbers and booleans unquoted', () => {
    expect(csvCell(42)).toBe('42')
    expect(csvCell(true)).toBe('true')
    expect(csvCell(false)).toBe('false')
  })

  it('writes an empty quoted cell for null and undefined', () => {
    expect(csvCell(null)).toBe('""')
    expect(csvCell(undefined)).toBe('""')
  })

  it.each(['=1+1', '+1+1', '-1+1', '@SUM(1)', '\t=1+1', '\r=1+1'])(
    'adds an apostrophe before formula text %j',
    (value) => {
      expect(csvCell(value)).toBe(`"'${value}"`)
    },
  )

  it.each(['-', '=', '-5', '+3.5', '-1,5'])('leaves harmless text %j unchanged', (value) => {
    expect(csvCell(value)).toBe(`"${value}"`)
  })

  it('keeps a value that tries to break out of its cell in one cell', () => {
    expect(csvCell('x";=1+1;"')).toBe('"x"";=1+1;"""')
  })

  it('writes an array with a quote and a separator as one quoted cell', () => {
    expect(csvCell(['a"b', 'c;d'])).toBe('"[""a\\""b"",""c;d""]"')
  })

  it('keeps multi-line text in one quoted cell with a real line break', () => {
    expect(csvCell('line one\nline two')).toBe('"line one\nline two"')
  })
})
