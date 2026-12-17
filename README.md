# prompt-ui-components

A shared UI component library for the **AET Prompt** system, built on [shadcn/ui](https://ui.shadcn.dev/).

Components are designed for **Module Federation** singleton usage, which ensures:
- A **consistent UI experience** across microfrontends
- **Reduced bundle size** by avoiding duplicate component loading
- **Unified UI state** such as shared toast handling across apps

For shared state primitives and shared TypeScript interfaces, use [`@tumaet/prompt-shared-state`](https://github.com/prompt-edu/prompt-shared-state).

---

## Package

`@tumaet/prompt-ui-components` provides:
- **36+ shadcn/ui base components** (buttons, dialogs, forms, tables, etc.)
- **PromptTable** — advanced data table with sorting, filtering, pagination, row selection, and URL-synced state
- **MinimalTiptapEditor** — rich text editor with toolbar, code highlighting, image support, and link management
- **Custom components** — date pickers, multi-select, management page headers, score level selectors, and more

---

## Buttons

Every button in PROMPT uses `Button` and picks its look from the action, never from `className`.
This section is the source of the conventions; the review skill points here.

| Action | Variant and size |
|---|---|
| Save, submit | `default`, with `status` |
| Confirm in a dialog, such as an import | `default`, with `status` |
| Cancel | `outline`, no icon, left of the primary action, stays usable while pending |
| Back | `outline` with a leading `ArrowLeft`, never `default` |
| Create in the page header | `default` with `Plus`, right in the header |
| Add inside a form | `outline`, with `Plus` |
| Edit in a row | `ghost`, `icon` |
| Edit in a card, with text | `outline` |
| Delete in a row or card | `ghost-destructive`, `icon`, opens `DeleteConfirmation` |
| Delete in a danger zone | `destructive`, opens `DeleteConfirmation` |
| Confirm a delete | `destructive` in `DeleteConfirmation`, with its `status` |
| Export, download | `outline`; in a row `ghost`, `icon` |
| Upload, import (opens the picker) | `outline` |
| Paging | `outline`, chevron leading for back, trailing for forward |
| Close, clear | `ghost`, `icon` |
| Logout | `ghost` |
| Retry inside an error text | `link`, inline with `className='h-auto p-0'` |
| Pick one of a few states, switch a view | `ToggleGroup`, not buttons |
| Public entry (login, course landing) | `brand` |

Variants: `default`, `outline`, `ghost`, `ghost-destructive` (neutral, red on hover), `destructive`,
`brand` (TUM blue), `link`. `secondary` is deprecated: use `outline`.
Size: one height, 40 px, the height of `Input` and `Select`, so buttons line up with fields.
Icon-only buttons use `size='icon'` (40 x 40); `ToggleGroup` keeps its default size too. `sm` and
`lg` are deprecated too. Deprecated values still work for older callers, the plugin reports every
use, and a later major version removes them.
`brand` needs the `brand` color from `tailwind-config.js`. The tokens live in `src/index.css`. An
app with its own token file has to copy `--brand`, `--brand-foreground`, `--destructive`
(`#dc2626` in light and dark mode) and `--destructive-text` (red for text: `#b91c1c` in light,
`#f87171` in dark mode) from there when it upgrades: `DeleteConfirmation` now takes its red from
`--destructive`, and on the old, lighter red white text has only 3.6:1 contrast. Without
`--destructive-text`, red text such as the title of an error toast stays in the neutral text color.

Rules:

- **One primary action** per page, card and dialog. It is `default`, `destructive` in the delete
  dialog and the danger zone, and `brand` on public pages. Everything next to it is `outline` or
  `ghost`. Secondary actions sit left, the primary action right.
- **Icons**: one icon as a direct child in front of the text, plus at most a trailing chevron or
  external-link icon. No size or spacing classes: `Button` sizes icons to 16 px and spaces them
  with `gap-2`. Color classes such as `text-muted-foreground` and `ml-auto` for a trailing chevron
  are fine.
- **Icon-only** buttons (`size='icon'`) need a name, `aria-label`, `aria-labelledby` or
  `sr-only` text, and a `Tooltip` with the same text. In a row the name says which row:
  "Delete Jane Doe".
- **Row actions**: right-aligned; from three actions on, a menu behind `MoreHorizontal`.
- **Disabled** only with a reason. If the reason is not visible, such as a missing required field,
  it goes in a `Tooltip` or next to the button.
- **Deleting** something persistent always goes through `DeleteConfirmation`. Removing a row from an
  unsaved form does not need it.

### Save feedback with `status`

```tsx
const mutation = useMutation({
  mutationFn: save,
  // The reason comes from the server. With axios, error.message only says
  // "Request failed with status code 409".
  onError: (error: AxiosError<{ error?: string }>) =>
    toast({
      variant: 'destructive',
      title: 'Could not save',
      description: error.response?.data?.error ?? 'Please try again later',
    }),
})

<Button status={mutation.status} onClick={() => mutation.mutate(values)}>
  <Save />
  Save
</Button>
```

| `status` | Shows | Behavior |
|---|---|---|
| `idle` | children | normal |
| `pending` | spinner instead of the leading icon, text stays | blocks clicks, keeps focus, `aria-busy` |
| `success` | check and `successLabel` ("Done") | back to idle after 2 s |
| `error` | alert icon and `errorLabel` ("Retry") in red | until `status` changes; a click retries |

The width never changes: all states sit in the same grid cell and only the current one is visible,
so the button always has the width of its widest state. Content without an icon keeps 12 px on each
side free for the spinner. The spinner replaces the leading icon and a trailing chevron stays; with
only a trailing icon, the spinner shows in front and the icon waits. An icon-only button
(`size='icon'`) shows only the state icon. An error keeps the weight of the button: `default`,
`brand` and `destructive` turn solid red, while `outline` (with a red border), `ghost`,
`ghost-destructive` and `link` only get red text.
Pass `status` from the first render on, even as `'idle'`, so the button starts at its final width.

Both default labels fit every action, so creating, importing and sending need no labels of their
own. Set `successLabel` or `errorLabel` only for a more exact word, such as "Sent". Keep it to one
short word: the button is as wide as its longest label from the start, so "Invitation sent" makes a
"Send" button about 60 px wider. A longer message belongs in a toast.

Pending sets `aria-disabled` instead of `disabled`: a disabled button drops the keyboard focus, so
the user would lose their place. On error the button keeps naming what a click does (`errorLabel`),
and an `aria-live` region next to it announces "Failed"; on success it announces `successLabel`.
That region is a sibling in front of the button. Tailwind 4's `space-*` and `divide-*` style every
child but the last, so the spacing stays as it is without `status`; only a rule that counts
children, such as `first:`, now sees the region first. A pending button swallows its click, so a
clickable row around it does not react either. Without a mutation, pass
`status={isUploading ? 'pending' : 'idle'}`. `asChild` ignores `status`. The type is exported as
`ButtonStatus`.

Skip the success toast when the view stays; keep the error toast with the reason. That toast
(`variant: 'destructive'`) is light with a red title, so the button stays the loud part. A dialog that
closes after saving keeps its success toast, because the button is gone with it. The mutation lives
in the parent, so its status outlives the dialog: call `mutation.reset()` when such a dialog closes,
or it opens again showing the old result. `DeleteConfirmation` handles that itself. The same goes
for any button that is not always rendered, such as one in a tab or an inline edit: when it shows
again, it skips an old `success` by itself, but an old `error` stays red until `reset()`.

`DeleteConfirmation` takes the same `status`, usually `deleteMutation.status`. With it, the dialog
stays open while deleting and closes on success; on error it stays open and its Delete button
becomes Retry. The dialog is gone after a success, so a success toast is the caller's job, as for
every dialog that closes. Without it, the dialog closes as soon as Delete is clicked. When one
mutation serves every row, a delete that still runs blocks Delete in the next dialog too, but only
the delete started in a dialog shows its result there and closes it.

### Checks

The package ships the conventions as a [Biome](https://biomejs.dev/) plugin. Add it to the
project's `biome.json`, and the `biome check` that already runs in CI, in the editor and for agents
enforces it with the rules of the installed library version:

```json
{
  "plugins": ["./node_modules/@tumaet/prompt-ui-components/biome/prompt-ui.grit"]
}
```

| Rule | Reports |
|---|---|
| `prompt-ui/raw-button` | a raw `<button>` instead of `Button` |
| `prompt-ui/icon-size` | `h-*`, `w-*`, `size-*` (also `sm:h-4`, `h-[18px]`, `w-1/2`, `!h-5`, `size-5!`), `mr-1`, `mr-2`, `ml-1`, `ml-2` on icons inside `Button` |
| `prompt-ui/icon-button-label` | `size="icon"` without `aria-label`, `aria-labelledby` or `sr-only` text |
| `prompt-ui/button-size` | `size="sm"` or `"lg"` on `Button` |
| `prompt-ui/button-color` | `bg-*`, `text-*` and `border-*` with a palette or token color on `Button` |
| `prompt-ui/button-status` | an own spinner inside `Button`: `Loader2`, `LoaderCircle` or a `className` with `animate-spin` |
| `prompt-ui/no-secondary` | `variant="secondary"` |
| `prompt-ui/no-confirm` | `window.confirm`, `globalThis.confirm` and `confirm('...')` unless the file has its own `confirm` |

An own control that is not an action button keeps its `<button>` with a reason:
`{/* biome-ignore lint/plugin: selectable card, not an action */}`.
The comment silences the line below it. `icon-size`, `button-size`, `button-color` and
`no-secondary` report the attribute, so on a `Button` that spans several lines the comment goes
right above that attribute, as `// biome-ignore lint/plugin: <reason>`.
Nested `biome.json` files that extend the root config inherit the plugin.

The plugin reads syntax, not types, so it has limits:

- `icon-size` only checks self-closing icons imported from `lucide-react`; other components such as
  an avatar keep their sizes.
- `icon-button-label` and `button-size` read any size expression with a quoted value, so
  `size={compact ? 'icon' : 'default'}` counts as icon-only and needs an `aria-label` too. That label does no harm
  in the text case. Only text inside an element such as `<span className='sr-only'>` counts as a
  name.
- `button-color` knows the palette and token names, such as `bg-red-600` and `text-destructive`.
  Arbitrary values (`bg-[#dc2626]`), other tokens (`bg-background`), gradients and `ring-*` pass.
- `no-confirm` looks at the whole file, not at scopes: one own `confirm` silences every bare
  `confirm('...')` in that file. `window.confirm` always reports.
- An icon-only button at the default size, the variant per action and one primary
  action per view are left to the review skill.

### Review

`skills/review-ui/SKILL.md` covers what the plugin cannot see, such as the variant per action and
one primary action per view. It ships in the package, so reviewers in a consuming project read
`node_modules/@tumaet/prompt-ui-components/skills/review-ui/SKILL.md` and get the version that
matches the installed library.

---

## Server-paged tables

`PromptTable` and `PromptTableURL` own a search box, sortable column headers and a pagination bar,
and all three act on the rows currently in `data`. That is right for a table holding the whole data
set and wrong for one fed a single server page: the search would narrow the page instead of the
data set, and the headers would reorder it.

A consumer that drives those concerns itself hands them over with `serverDriven`:

```tsx
// The consumer searches, sorts and pages on the server and passes one page at a time.
<PromptTable data={page.entries} columns={columns} serverDriven />

// Or per concern - here the table still owns the search box and the column headers.
<PromptTable data={page.entries} columns={columns} serverDriven={{ pagination: true }} />
```

| Flag         | What the table stops doing                                               |
| ------------ | ------------------------------------------------------------------------ |
| `search`     | drops the built-in search box; the global filter no longer narrows `data` |
| `sorting`    | renders plain column headers; `data` is no longer reordered              |
| `pagination` | drops the pagination bar; every row in `data` renders as one page        |

`serverDriven: true` is shorthand for all three. Column `filters` stay client-side either way; when
the search box is gone the filter menu moves out of it and gets its own button.

The prop only stops the table from doing the work - fetching the matching page stays with the
consumer. `onSortingChange`, `onSearchChange` and `onColumnFiltersChange` report the state the table
still owns and are safe to hang a request on: they fire once the table has committed the new value.

---

## Date pickers

`DatePicker` and `DatePickerWithRange` are typable text fields with a calendar button. Dates are
shown as `dd.MM.yyyy`; typing also accepts `d.M.yyyy`, `dd/MM/yyyy` and ISO `yyyy-MM-dd`. Typed
text commits on Enter or blur, shows as invalid while it is not a real day, and reverts to the last
valid date when left that way. Clearing a field selects no date.

```tsx
<DatePicker id='releaseDate' date={date} onSelect={setDate} />

// Adds an HH:mm field. A new date keeps the selected time; a first date gets defaultTime.
<DatePicker date={deadline} onSelect={setDeadline} withTime defaultTime='23:59' />

// Separate start and end fields. A typed end before the start swaps them, a typed start after the
// end clears the end, and an end without a start is only selected once a start is typed.
<DatePickerWithRange date={range} setDate={setRange} />
```

---

## Participant navigation

`ParticipantNavigation` puts previous / next buttons on a participant's detail page, at the left
and right edge, with the current position (`3 / 12`) between them. The buttons carry the
neighbors' names from `md` up and truncate long ones; below that they show only the chevron.

```tsx
// `participants` is already in the order to step through, e.g. the sorted or filtered list the
// detail page was opened from. The page decides the URL.
<ParticipantNavigation
  participants={orderedParticipations}
  currentId={participation.courseParticipationID}
  onNavigate={(p) => navigate(`../${p.courseParticipationID}`, { relative: 'path' })}
  colorByStatus
/>
```

| Prop            | Default | Effect                                                              |
| --------------- | ------- | ------------------------------------------------------------------- |
| `colorByStatus` | `false` | tints each button with the pass status of the participant it leads to |
| `compact`       | `false` | puts chevron-only buttons into one centered box around the current participant's picture and name, without the position |
| `children`      | —       | shown after the name in the compact box from `sm` up, e.g. the participant's badges |
| `pictureHiddenReason` | — | hides the picture in the compact box behind a neutral marker, as `StudentProfile` does; pass the same reason to both |

The previous button is disabled on the first participant and the next button on the last, so
reaching the end of the list is visible.

### Sticky header

`StickyHeader` docks below the management console's header while the page scrolls, so previous /
next stays reachable on long detail pages. Its children are a function of the docked state, and
the optional `expandedContent` collapses once it docks. The docked bar has a background and a
shadow of its own; with `floating` it has neither and lets clicks through to the page, e.g. for a
compact `ParticipantNavigation`, whose box opts back in with `pointer-events-auto`.

```tsx
<StickyHeader floating expandedContent={<ParticipantProfile participant={participant} />}>
  {(docked) => (
    <ParticipantNavigation
      participants={orderedParticipations}
      currentId={participant.courseParticipationID}
      onNavigate={navigateToParticipation}
      compact={docked}
    >
      <ParticipantBadges participant={participant} />
    </ParticipantNavigation>
  )}
</StickyHeader>
```

When the detail page is opened from a `PromptTable`, the order comes from the table: `onRowClick`
receives every row as the table shows it (searched, filtered and sorted, across all pages) as its
second argument.

```tsx
<PromptTable
  data={rows}
  columns={columns}
  onRowClick={(row, orderedRows) =>
    navigate(`${row.id}`, { state: { order: orderedRows.map((r) => r.id) } })
  }
/>
```

`resolveNavigationOrder(snapshotIds, liveIds, currentId)` picks the order on the detail page: the
table's order, without ids that no longer exist, as long as it still contains the current
participant, and the live order otherwise (e.g. when the page was opened in a new tab).

---

## Participation statistics

`PassStatusSummary` is a small donut with the number of participants in the middle and the count
per pass status next to it. Put it above a phase's participants table.

```tsx
<PassStatusSummary participations={participations} className='mb-4' />
```

`ParticipationStatistics` is the detail view: a status card, distributions by study degree, study
program, semester, gender, and nationality, and a score histogram. The lib never computes scores;
a phase that has them passes them in, and the score card shows only when `scores` is given.
`children` are placed first in the same grid, e.g. a phase's own status card.

```tsx
<ParticipationStatistics
  participations={participations}
  studyPrograms={studyPrograms}
  passStatusLabels={{ [PassStatus.PASSED]: 'Accepted', [PassStatus.FAILED]: 'Rejected' }}
  scores={participations.flatMap(({ score }) => (score === null ? [] : [score]))}
  scoreTitle='Application Score'
/>
```

`ScoreDistributionCard` shows the histogram on its own. Up to 12 distinct values within a range of
12 (a 1 to 5 scale, grades) get one bar per value; wider scores are grouped into about 10 even
ranges.

---

## Prerequisites

This project uses **Yarn 4** as specified in the `packageManager` field of each `package.json`. To work with this repository, enable Corepack, which will automatically use the correct Yarn version.

```bash
corepack enable
```

Corepack is included by default with Node.js 16.9+ and 14.19+. If you see an error like:

```text
error This project's package.json defines "packageManager": "yarn@4.13.0". However the current global version of Yarn is 1.22.22.
```

Run `corepack enable` to fix it.

---

## Development

### Building Locally

```bash
yarn install
yarn build
```

### Linting

```bash
# From within the package directory
yarn lint
```

### Unit Tests

```bash
yarn test
```

Vitest runs the colocated `src/**/*.test.ts(x)` files in a node environment; they are left out of the
build. Component tests opt into the DOM with `// @vitest-environment jsdom`.
`biome/prompt-ui.test.ts` runs the Biome plugin on `biome/fixtures/bad.tsx` and `good.tsx`: every
`expect:` comment in `bad.tsx` names the rules that line must report, and `good.tsx` must stay clean.
A changed rule comes with a changed fixture.

### Testing Before Release

```bash
yarn build
```

---

## Publishing Packages

Releases are automated with [semantic-release](https://semantic-release.gitbook.io/). There is no
manual version bump or GitHub release to create.

PR titles follow [Conventional Commits](https://www.conventionalcommits.org/), and the squash merge
turns the title into the commit on `main`. After every merge to `main`, the release job reads the
commits since the last tag and decides the next version:

| Commit                                   | Release | Example                                 |
| ---------------------------------------- | ------- | --------------------------------------- |
| `fix:`, `perf:`                          | patch   | `fix(table): keep the selection on sort` |
| `feat:`                                  | minor   | `feat: add a DatePicker time field`      |
| `feat!:` or a `BREAKING CHANGE:` footer  | major   | `feat!: drop the legacy table props`     |
| `chore:`, `docs:`, `ci:`, `refactor:`, … | none    | `docs: explain server-paged tables`      |

When a release is due, the job publishes `@tumaet/prompt-ui-components` to npm, commits the new
version in `package.json` back to `main`, tags it and creates a GitHub release with generated notes.
A `PR Title` check rejects titles that do not follow the format. Both the release and the PR title
workflows are shared across the organization and live in
[prompt-edu/.github](https://github.com/prompt-edu/.github); this repo only calls them and keeps its
own `.releaserc.json`.

---

## Package Information

| Package | Latest Version | Description |
|---|---|---|
| [@tumaet/prompt-ui-components](https://www.npmjs.com/package/@tumaet/prompt-ui-components) | ![npm](https://img.shields.io/npm/v/@tumaet/prompt-ui-components) | Reusable React UI components |
