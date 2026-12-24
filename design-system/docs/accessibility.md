# Accessibility and motion

## Contrast

Text is at least 4.5:1 on its surface. The one pair that fails is `fg-muted` on `sunken`, so it is not allowed.

## Focus and keyboard

Every control has a visible `focus` ring. Do not remove outlines without a replacement. Tab order follows reading order.

## Targets

Controls are 40px high by default (`control-md`). `control-sm` (32px) is for table rows and card headers on desktop.

## Motion

Motion confirms an action, it does not decorate. Presses scale to 98%. Entrances take 150 to 220ms with ease out. Nothing loops except loading indicators. `prefers-reduced-motion` turns animation off.
