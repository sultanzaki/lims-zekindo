# Zekindo LIMS design system

See it live at `/design` (Admin only). Tokens are in `src/styles/tokens.css`,
components in `src/components/ds/`.

## Rules

- Use tokens, never a hex value or a `text-[11px]` in a component.
- Six type sizes: display, title, heading, body, label, caption.
- Text: `ink-900` for content, `ink-600` for secondary, `ink-500` for metadata.
  Do not put `ink-500` on `ink-100` or darker; contrast is below 4.5:1.
- `brand-600` is the action colour; `brand-700` for brand-coloured text.
- ok, warn and bad mean something. Do not use them for decoration.
- One primary button per view. Approve is `success`, reject is `danger`.
- Cards use `rounded-card` and `shadow-raise`; controls use `rounded-control`.
- Status colours come from `SAMPLE_STATUS_TONE`, not from each screen.

## Migration

Existing screens still use the older `--color-*` variables and their own
classes. They move to these components one area at a time; the old variables are
removed when nothing uses them.
