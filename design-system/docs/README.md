# Zekindo LIMS

The laboratory information system of Zekindo: samples, test requests, results, approvals, certificates, inventory and safety data sheets. The people using it are analysts, supervisors, QA and admins who read numbers all day. The interface is calm, professional and dense enough to be a dashboard.

## Principles

- **The data is the decoration.** White cards on a cool grey page. Colour is for action and meaning.
- **One primary action per view.** Everything else is secondary or ghost.
- **A desktop screen is a dashboard.** Summary figures first, then the working table, then supporting panels. No lone card floating in empty space.
- **Status is never colour alone.** A badge always carries its word.

## Writing

- Interface copy is English, sentence case: "Register sample", not "Register Sample".
- Buttons start with a verb and name the object: "Approve result", "Export CSV".
- Do not use the long dash. Use a full stop or a comma.
- Emails to customers are formal Indonesian.
- Errors say what happened and what to do next: "Result is required before you submit."

## Colour

Components use the semantic tokens. The `brand-*` and `ink-*` palettes only feed them.

- Surfaces: `page` behind everything, `card` for panels and controls, `sunken` for tracks and disabled fields.
- Text: `fg` for content, `fg-secondary` for labels, `fg-muted` for metadata. Never put `fg-muted` on `sunken` (4.36:1).
- Action: `action` fill with `action-fg` text, `action-hover` on hover, `link` for brand coloured text, `focus` for focus rings.
- Meaning: `ok`, `warn`, `bad`. Use `-fg` on `-bg`, and `-solid` under white text.

## Type

Poppins for the interface, Roboto Mono for sample codes, lot numbers and measured values. Six sizes only: `display`, `title`, `heading`, `body`, `label`, `caption`. Weights are 400, 600 and 700.

## Shape and depth

`radius-card` (16px) for panels, `radius-control` (10px) for buttons and inputs, fully round only for badges and progress. Panels carry `shadow-raise`. `shadow-float` is for menus and dialogs.

## Iconography

Lucide, stroke 2, at 16px in buttons and 18px in alerts and tiles. No emoji. An icon without a label needs an accessible name.

## Logo

Use the files in Assets. The colour mark goes on `card` or `page`. The white mark goes on `brand-700` or darker. Do not put the mark in a box, stretch it or recolour it.
