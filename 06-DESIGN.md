# UI and UX

## Feel
Minimal, calm, dark. One accent colour. Content first.

## Colour tokens
| Token | Value |
|---|---|
| bg | `#0E0F12` |
| surface | `#17191E` |
| raised | `#20232A` |
| border | `#2A2E36` |
| text | `#ECEEF2` |
| muted | `#9AA1AD` |
| accent | `#5EE6A8` |
| on-accent | `#0E0F12` |
| warning | `#F5B84B` |
| danger | `#F2707A` |

Accent presets: mint (default), blue `#6AA9FF`, violet `#B49BFF`, amber `#F5B84B` (warning then uses `#FF9457`).

## Type and shape
- Inter for text; Space Grotesk for headings and large numbers; both bundled
- Sizes 12, 14, 16, 20, 28; tabular numbers for stats
- Spacing steps of 4; card radius 16, button radius 12
- Lucide icons only

## Layout
- **Phone:** bottom bar with Today, All, +, Goals, Review; Settings at top right
- **Laptop (1024 px and up):** left sidebar and content area up to about 1100 px
- Add opens as a bottom sheet on phones and a dialog on laptops

## Components
Button, Input, Select, Sheet, Dialog, Card, Tabs, Chip, Checkbox row, Progress ring, Progress bar, Heatmap, Chart card, Empty state, Toast with Undo, Sync badge, Confirm dialog.

## Behaviour
- Log in two or three taps; remember last used values
- Deleting shows Undo
- Touch targets at least 44 px
- Animations about 150 ms; respect reduced motion
- Status never shown by colour alone

## Charts
- Accent for the main series, greys for comparison
- Ranges: week, month, year, all
- Tap a point to see its entries
- With no data, show a short hint and an Add button

## Tiko
In v1, only the name and a small dot-face in the app icon and empty states. No chat button.
