# Design pass, Dec 13 2026

Two lists the owner sent, applied to ChanceClub's web app (`web/`). Branch `design-pass-dec13`.
Nothing here is deployed; nothing outside `web/` and `docs/` changed.

## Video 1 - 17 design polish tips

| # | Rule | What changed |
| --- | --- | --- |
| 1 | Fewer alignment lines | Hero lost the eyebrow line and the three-item trust row; join-code and name now share one row from 720px up (`.hero-fields`). Every section shares the `.page` container edge. |
| 2 | Meta tags + preview image | `web/index.html` gained description, canonical, OG and Twitter tags; `web/public/og.png` is a 1200x630 shot of the real landing page. |
| 3 | 24 fps or more | Motion is transform/opacity only (compositor work), no width/height animation on text, durations 120-500ms, and every animation still honours `prefers-reduced-motion` and the in-app motion setting. |
| 4 | All shades the same hue | Checked every theme: the neutral ramps already share one hue per theme. The one exception was `candy`, whose ink was purple (283deg) on a pink (328deg) theme; it now sits at 330deg with its ramp. |
| 5 | Buttons on one line | Removed the i18n safety rule that let labels wrap onto two lines; `.btn` is nowrap and grows instead. |
| 6 | Eased gradients | The two remaining gradients (candy and sunset primary buttons) carry a midpoint stop so the ramp eases instead of jumping; every other gradient was removed rather than eased. |
| 7 | Slashed zeros in code | `--mono` is JetBrains Mono with `font-feature-settings: 'zero' 1`, applied to `.mono`, codes, party codes, step numbers and the number display. |
| 8 | Fade overlays as a group | Draw-and-guess overlay and the kick scrim fade as one container (`.dr-overlay`, `.kick-scrim`), children no longer animate separately. |
| 9 | Highlights stick out | Hover and focus highlights are `outline` with offset, so they sit outside the element instead of moving or resizing it. |
| 10 | Use my design system | One token set at the top of `styles.css`: 4-point spacing, one radius scale, 13px type floor, tinted shadows, one focus ring. Written up in `docs/design-system.md`. |
| 11 | Keep the focus ring | Added a global `:focus-visible` ring (`--focus`) on links, buttons, inputs, summaries and anything tabbable; inputs keep it alongside their ring shadow. Verified with a keyboard screenshot. |
| 12 | Nothing scrolls sideways | No element overflows at 320, 390 or 1440 (checked element-by-element in headless Chrome). Wide content scrolls inside its own box. |
| 13 | No thin small text | 13px floor everywhere, body 14px at weight 500, no light weights. Smallest labels went from 9-11px to 13px. |
| 14 | Urgency in words | Secondary actions became text buttons so the main action is unmistakable; labels stay literal ("Start a party", "Join party"). No urgency theatre was added, because the product is a party game, not a checkout. |
| 15 | Full screens in svh | `.shell` is `100svh`, `.auth-shell` is `68svh`, with a `100vh` fallback for older browsers. |
| 16 | Tint shadows on colour | Every shadow is mixed from `--shadow-hue`, a dark tint of the theme's own hue, instead of `rgba(0,0,0,...)`. |
| 17 | Hang the quote marks | `hanging-punctuation: first allow-end last` on headings, leads, body copy, prompt text and blockquotes. |

## Video 2 - 20 anti-slop tricks

| # | Item | What changed |
| --- | --- | --- |
| 1 | Purple gradient | Removed. `candy`'s purple ink and purple glow are gone (ink is now plum-rose at the theme's own hue); the last `#7c5cff` fallback in CSS is gone. |
| 2 | Gradient text | Removed from the Wall of Fame title, which is now solid gold. |
| 3 | Glow | Removed: neon/terminal/amber text glows, neon card and button glows, Wall of Fame and trophy glows, the founder ring is the only remaining accent ring (it marks a real status). |
| 4 | Glossy blob | The radial `--glow` blobs behind the page are gone in all 16 themes; the faint grid texture stays. |
| 5 | Emoji in the nav | Already clean: the nav uses the app's own SVG glyphs. No change needed. |
| 6 | Pill above headline | Removed the "ChanceClub" eyebrow above the hero headline and the duplicate category label above game names on the detail page. |
| 7 | Say what it does | Card descriptions already say what each game does; the page description and OG copy now say what the app does in one sentence. |
| 8 | Hype words | Cut the footer slogan "PLAY MORE, SCROLL LESS". Brand lines the owner wrote (the hero headline) were left alone. |
| 9 | Centred everything | The "Can't decide" picker is left-aligned like the rest of the page; the Wall of Fame hero is left-aligned. |
| 10 | One main button | One filled button per screen: hero keeps "Play with friends" and "Play solo" is a text button; the game detail keeps "Start a party" with solo as text; the nav active state is an underline, not a filled pill. |
| 11 | Fake reviews | None existed. Nothing added. |
| 12 | 4-point grid | Spacing tokens `--s-1..--s-11` on the main surfaces (page, hero, sections, cards, topbar, footer); 4/8/12/16/20/24/32/40/48/64/80 only. |
| 13 | Pill corners | `--btn-r`/`--ctl-r` are 12px and every `border-radius: 999px` is now a radius token, across all themes. |
| 14 | Not Inter | Already Manrope (plus Cairo for Arabic, and theme fonts); nothing to do. |
| 15 | Stat banner | Removed the three-check trust strip under the hero. The Ranks screen's real numbers stay, they are data, not decoration. |
| 16 | Tiny ALL CAPS | Gone: eyebrow labels, brand tagline, group labels, card badges, mode chips, "how it works" keys, footer slogan, field labels. They are sentence case at 13px, weight 600. |
| 17 | Icon boxes | Removed the box behind game glyphs on cards, the game detail mark and the sidebar mini rows; the glyphs are now bare. |
| 18 | Cards say something | Every game card keeps its one-line description; the party cards show the code and player count. |
| 19 | Bouncing | No idle bobbing (the brand die no longer floats), no hover lifts, the dice tumble plays once instead of looping, overshoot easings replaced with `--ease-out`. |
| 20 | One bright moment | The accent is the single filled action; nav, chips, cards and secondary buttons are neutral. |

## Not changed, on purpose

- **Themes.** All 16 themes are a product feature. They keep their own palettes, fonts and radii, but every theme now obeys the same rules above (no glow, no pills, 13px floor, tinted shadows).
- **Brand copy the owner wrote.** The hero headline ("The good kind of chaos.") and the game names are his voice, not slop.
- **Features and product logic.** No feature was added, removed or reworded beyond the copy rules above.
- **The faint grid texture** behind the page. It is a texture, not a blob; it stays.
