---
name: review-ui
description: Review React UI code against the PROMPT UI conventions of @tumaet/prompt-ui-components (button variants and sizes, save feedback with status, delete confirmation, icon-only labels). Use when reviewing a diff or PR that touches .tsx files in a project that uses the library, or a change to prompt-lib itself.
---

# Review UI against the PROMPT conventions

This skill ships inside `@tumaet/prompt-ui-components`, so it matches the installed library version.
In a consuming project it lives at `node_modules/@tumaet/prompt-ui-components/skills/review-ui/SKILL.md`.
The conventions themselves live in the README of the same package, section "Buttons" with its
subsection "Save feedback with `status`"; section "Checks" lists what the plugin already enforces.
Read them before reviewing.

Inspect the diff (`git diff`, `git diff --staged`, or the PR) and the touched files. Do not modify files.

## 1. Run the checks

- Run `yarn biome check <changed paths>` in the project.
- In a consuming project, `biome.json` loads
  `./node_modules/@tumaet/prompt-ui-components/biome/prompt-ui.grit`. A project switches it on in
  the PR that cleans it up, so until then the line is missing: say so once (should-fix) and check
  the changed lines against the rules in the README section "Checks" by hand. prompt-lib itself
  does not load it, so check its components that use `Button` against the README section "Checks"
  and section 2 by hand, and add section 3.
- Every `prompt-ui/*` finding is blocking: it fails CI, or will once the project loads the plugin.
- A `biome-ignore lint/plugin` needs a reason that holds: an own control such as a selectable card or a
  dropzone, never an action button.

## 2. Check what the plugin cannot see

1. **Variant per action** (should-fix): each button matches its row in the README table "Buttons".
2. **One primary action** (should-fix): at most one `default` (or `destructive`, `brand`) button per
   page, card and dialog. Secondary actions sit left, the primary action right (nit).
3. **Icon-only buttons the plugin misses** (blocking): a button with only an icon and `size='sm'` or
   the default size, or with spread props (`{...props}`), which the plugin skips. It needs
   `size='icon'` or `'icon-sm'` and a name: `aria-label`, `aria-labelledby` or `sr-only` text. Every
   icon-only button also needs a `Tooltip` with the same text, which the plugin does not check
   (should-fix). In a row the name says which row (should-fix).
4. **Save feedback** (should-fix): saving and submitting use `status={mutation.status}`. No label
   swaps like "Saving...". No success toast when the view stays; the error toast with the reason
   stays. A success toast is fine when a dialog closes after saving. `status` is passed from the
   first render on (`'idle'` is fine), never switched on only while saving: the button reserves the
   width of its widest state, and it can only do that while it knows it has a status. `asChild`
   ignores `status`, so a save or submit button does not use `asChild`. A dialog whose button has
   `status` calls `mutation.reset()` when it closes, or it reopens with the old result.
5. **Deleting** (blocking): a persistent delete goes through `DeleteConfirmation`. Removing a row
   from an unsaved form does not need it. When the delete is a mutation, `DeleteConfirmation` gets
   `status={deleteMutation.status}` (should-fix).
6. **Exclusive choices** (should-fix): pass/fail, view switches and similar use `ToggleGroup`, not
   buttons colored by state.
7. **Disabled** (should-fix): only with a reason the user can see, next to the button or in a
   `Tooltip`. Cancel stays usable while the primary action is pending.
8. **Row actions** (nit): right-aligned; from three actions on, a menu behind `MoreHorizontal`.
9. **Icons the plugin misses** (nit): icons that are not from `lucide-react` or not self-closing
   carry no size or spacing classes either. One leading icon per button, plus at most a trailing
   chevron or external-link icon.
10. **Dark mode** (should-fix): no colors that only work in light mode; variants and tokens handle
    both.

## 3. Changes to prompt-lib itself

- A changed rule in `biome/prompt-ui.grit` comes with changed fixtures in `biome/fixtures/` and a passing
  `biome/prompt-ui.test.ts` (blocking).
- A new or stricter rule can turn consuming projects red: the commit type is `feat`, and the PR says which
  rule changed (should-fix).
- A change to the `Button` API or the conventions updates the README sections "Buttons", "Save
  feedback with `status`" and "Checks" and this skill in the same PR (should-fix).
- Components use tokens (`bg-primary`, `text-destructive`, ...), not hard-coded palette colors. A palette
  color is fine only for a contrast fix with a comment that says why (should-fix).

## Report

Findings with `file:line`, grouped by severity (blocking / should-fix / nit), each with the fix in one
sentence. If everything is clean, say so in one line.
