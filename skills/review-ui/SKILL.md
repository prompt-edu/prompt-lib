---
name: review-ui
description: Review React UI code against the PROMPT UI conventions of @tumaet/prompt-ui-components (button variants and sizes, save feedback with status, delete confirmation, icon-only labels). Use when reviewing a diff or PR that touches .tsx files in a project that uses the library, or a change to prompt-lib itself.
---

# Review UI against the PROMPT conventions

This skill ships inside `@tumaet/prompt-ui-components`, so it matches the installed library version.
In a consuming project it lives at `node_modules/@tumaet/prompt-ui-components/skills/review-ui/SKILL.md`;
the README of the same package has the full button table and the `status` docs.

Inspect the diff (`git diff`, `git diff --staged`, or the PR) and the touched files. Do not modify files.

## 1. Run the checks

- Run `yarn biome check <changed paths>` in the project.
- The project's `biome.json` must load `./node_modules/@tumaet/prompt-ui-components/biome/prompt-ui.grit`.
  If the line is missing, that is blocking.
- Every `prompt-ui/*` finding is blocking.
- A `biome-ignore lint/plugin` needs a reason that holds: an own control such as a selectable card or a
  dropzone, never an action button.

## 2. Check what the plugin cannot see

Match each button to its action:

| Action | Variant and size |
|---|---|
| Save, submit, confirm | `default` (`sm` inside cards), with `status` |
| Cancel | `outline`, no icon |
| Back | `outline` with `ArrowLeft` |
| Create in the page header | `default` with `Plus`, one per page |
| Add inside a form | `outline`, `sm`, with `Plus` |
| Edit in a row | `ghost`, `icon-sm` |
| Delete in a row or card | `ghost-destructive`, `icon-sm` |
| Delete in a danger zone, confirm a delete | `destructive` |
| Export, download, upload, import | `outline` |
| Paging | `outline`, `sm`, with a chevron |
| Close, clear | `ghost`, `icon-sm` |
| Retry inside an error text | `link` |
| Switch a view, set a status | `ToggleGroup` |
| Public entry (login, course landing) | `brand`, `lg` |

Then check:

1. **One primary action per view** (should-fix): at most one `default` button per page, card or dialog footer.
2. **Icon-only buttons** (blocking): size `icon` or `icon-sm`, an `aria-label`, and a `Tooltip` with the same
   text. The plugin only sees buttons that already have an icon size, so look for icon-only buttons with
   `size='sm'` or the default size too.
3. **Save feedback** (should-fix): saving and submitting use `status={mutation.status}`. No label swaps like
   "Saving...", no own spinner. No success toast when the view stays; the error toast with the reason stays.
   A success toast is fine when a dialog closes after saving.
4. **Deleting** (blocking): a persistent delete goes through `DeleteConfirmation`. Removing a row from an
   unsaved form does not need it.
5. **Exclusive choices** (should-fix): pass/fail, view switches and similar use `ToggleGroup`, not buttons
   colored by state.
6. **Icons** (nit): icons inside `Button` carry no size or spacing classes. Color classes such as
   `text-muted-foreground` are fine, `ml-auto` for a trailing chevron too.
7. **Dark mode** (should-fix): no colors that only work in light mode; variants and tokens handle both.

## 3. Changes to prompt-lib itself

- A changed rule in `biome/prompt-ui.grit` comes with changed fixtures in `biome/fixtures/` and a passing
  `biome/prompt-ui.test.ts` (blocking).
- A new or stricter rule can turn consuming projects red: the commit type is `feat`, and the PR says which
  rule changed (should-fix).
- A change to the `Button` API or the conventions updates the README sections "Buttons" and "Checks" and this
  skill in the same PR (should-fix).
- Components use tokens (`bg-primary`, `text-destructive`, ...), not hard-coded palette colors. A palette
  color is fine only for a contrast fix with a comment that says why (should-fix).

## Report

Findings with `file:line`, grouped by severity (blocking / should-fix / nit), each with the fix in one
sentence. If everything is clean, say so in one line.
