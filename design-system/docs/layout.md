# Layout and page patterns

## Shell

A fixed sidebar (`sidebar-width`, 256px) from 768px up, with grouped menus. No top bar. Below 768px the sidebar gives way to the bottom navigation.

Content has 16px side padding on phones and 32px on desktop. Cards sit 16px apart.

## Dashboard

1. `PageHeader` with the date and the primary action.
2. One `StatGroup` with three to five figures.
3. A 2:1 grid: the work queue on the left, summaries (`Progress`) on the right.

## List

1. `PageHeader` with the primary action.
2. `Tabs` or filters, then one flush `Card` holding a `Table`.
3. `EmptyState` inside the card when nothing matches.

## Detail

1. `PageHeader` with eyebrow, record code, status `Badge` and actions.
2. A 2:1 grid: results and history on the left, facts about the record on the right.
3. Approval actions stay in one place: `success` to approve, `danger` to reject.

## Form

One `Card` per group of fields, two columns on desktop and one on phones. Actions at the end, primary last.
