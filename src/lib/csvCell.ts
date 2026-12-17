// A spreadsheet runs a cell that starts with one of these characters as a formula.
const FORMULA_START = /^[=+\-@\t\r]/
const SIGNED_NUMBER = /^[+-]\d+([.,]\d+)?$/

/**
 * Turns a value into one cell of a CSV export.
 *
 * Names and answers come from applicants, so text a spreadsheet would run as a formula gets a
 * leading apostrophe, which makes the spreadsheet show it as plain text.
 * Every text cell is quoted and inner quotes are doubled, because that is the only escape CSV
 * knows; otherwise a quote or a separator in the value would end the cell early.
 * A single character (several phases use `-` as a placeholder) and a signed number such as `-5`
 * cannot run anything, so they stay as they are.
 */
export const csvCell = (value: unknown): string => {
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  const text =
    value == null ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value)
  const isFormula = text.length > 1 && FORMULA_START.test(text) && !SIGNED_NUMBER.test(text)
  return `"${(isFormula ? `'${text}` : text).replace(/"/g, '""')}"`
}
