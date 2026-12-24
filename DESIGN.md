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

## In the app

Every screen uses these tokens; the old `--color-primary` style variables are gone.
In `style` props and SVG attributes write `var(--color-action)`, not a hex value.
`warn-accent` is for dots and bars only.

Still on literal values: email templates, the share image and manifest, the mascot,
WhatsApp green, the dark scanner accents and the sizes on printed labels and
certificates. `components/ui/*` keeps the full-width phone sizes on top of the same tokens.

## Claude design system

`design-system/` holds its guidelines and previews. After changing tokens or a
component, regenerate with `TOOLS=<dir> node design-system/build.mjs <outDir>`
(see the top of the script) and update the design system from that folder.
