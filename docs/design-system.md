# ChanceClub design system

One set of tokens in `web/src/styles.css` drives every screen and every theme.
Nothing in a component should invent its own spacing, radius, size or shadow.

## Tokens (top of `web/src/styles.css`)

| Group | Tokens | Rule |
| --- | --- | --- |
| Spacing | `--s-1` 4px, `--s-2` 8px, `--s-3` 12px, `--s-4` 16px, `--s-5` 20px, `--s-6` 24px, `--s-7` 32px, `--s-8` 40px, `--s-9` 48px, `--s-10` 64px, `--s-11` 80px | Every gap, pad and margin is one of these. Nothing between steps. |
| Radius | `--r-xs` 6px, `--r-sm` 10px, `--r-md` 14px, `--r-lg` 20px, `--r-xl` 28px, `--btn-r` 12px, `--ctl-r` 12px | One scale. No pill shapes. A theme may change the values, never the steps. |
| Type | `--t-xs` 13px, `--t-sm` 14px, `--t-md` 16px, `--t-lg` 18px, `--t-xl` 22px, `--t-2xl` 28px, `--t-3xl` 28-40px, `--t-display` 36-62px | 13px is the floor. Body copy is 14px. Weights: 500 body, 600 labels, 700 buttons, 800 headings. |
| Shadow | `--shadow`, `--shadow-sm`, `--shadow-hue` | Shadows are mixed from `--shadow-hue`, a dark tint of the theme's own hue, never pure black. |
| Focus | `--focus` 2px solid ink, `--focus-offset` 3px | Every focusable element shows this ring on `:focus-visible`. Nothing sets `outline: none`. |
| Motion | `--ease`, `--ease-out` | Transform and opacity only, no overshoot, nothing bobs on its own. |

## Colour

Each theme block sets the same token names, so a component never knows which theme is on.
A theme's greys share one hue; `--hit`, `--near`, `--miss` are the only semantic exceptions
and `--accent` is the one bright colour on a screen. The accent is used for the primary
action, and nothing else competes with it: secondary actions are text or ghost buttons.

## Layout

- One container: `.page` is `min(1180px, 100% - 40px)`, every section shares its left edge.
- Screens are measured in `svh`, so mobile browser chrome cannot push content off screen.
- Nothing scrolls sideways at 320px. Wide content (brackets, player rails) scrolls inside
  its own box with `overscroll-behavior-x: contain`.
- Cards carry a sentence that says what the thing does, not a category label.

## Labels and copy

- No tiny all-caps labels. Labels are sentence case at 13px, weight 600, `--muted`.
- Buttons say what happens ("Start a party"), never a vague verb.
- Buttons stay on one line.

## Where the rules came from

The two design videos the owner sent on Dec 13 2026: "17 Design Polish Tips" and
"20 niche UI tricks to fix an AI slop website". `docs/design-pass-dec13.md` maps every
rule to what changed.
