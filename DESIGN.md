# Zekindo LIMS design system

See it live at `/design` (Admin only). Tokens are in `src/styles/tokens.css`,
components in `src/components/ds/`.

## Rules

- Use tokens, never a hex value or a `text-[11px]` in a component.
- Six type sizes: display, title, heading, body, label, caption.
- Components use semantic tokens (`page`, `card`, `sunken`, `line`, `fg`, `action`,
  `link`, `focus`). The `brand-*` and `ink-*` palettes only feed them.
- Do not put `fg-muted` on `sunken`; contrast is below 4.5:1.
- ok, warn and bad mean something. Do not use them for decoration.
- One primary button per view. Approve is `success`, reject is `danger`.
- Cards use `rounded-card` and `shadow-raise`; controls use `rounded-control`.
- Status colours come from `SAMPLE_STATUS_TONE`, not from each screen.

## Migration

Existing screens still use the older `--color-*` variables and their own
classes. They move to these components one area at a time; the old variables are
removed when nothing uses them.

## Claude design system

`design-system/` holds its guidelines and previews. After changing tokens or a
component, regenerate with `TOOLS=<dir> node design-system/build.mjs <outDir>`
(see the top of the script) and update the design system from that folder.
