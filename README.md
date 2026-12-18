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

Vitest runs the colocated `src/**/*.test.ts` files in a node environment; they are left out of the
build.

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
