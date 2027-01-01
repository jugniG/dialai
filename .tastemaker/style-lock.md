# Style lock: Dialai / DialSite web app

Thesis: the phone call is the interface. The phone number is the product's main control, so it is set at display scale. Everything else stays quiet, printed and ruled, like a trade price card.

Mood: warm, leaning technical. Light mode everywhere except `/live` (the judges' control room), which is dark.

## Type
- Display + body: Archivo (variable; `stretch-condensed` utility = 78% width for numerals and the phone number).
- Mono: IBM Plex Mono, for timestamps, links, status labels and short technical captions only. Never body copy.
- Sample customer site on the landing page only: Georgia (`font-specimen`), so it reads as somebody else's site.
- No italic headings. Headline line-height floor 1.0.

## Color contract (tokens in `apps/web/src/styles.css`)
| Token | Hex | Use |
|---|---|---|
| paper | #f2f0ea | page background |
| sheet | #fbfaf6 | raised surfaces, thumbnails, drawers |
| ink | #1b1a17 | text, primary button fill |
| graphite | #6b665b | secondary text (5.0:1 on paper) |
| rule | #d6d1c4 | hairlines only, decorative |
| signal | #c8361b | live dots, strike-throughs, focus ring, error rules (4.6:1 on paper). Accent, never a large fill |
| go | #2f6b3f | paid / live / success (5.6:1 on paper) |
| night / night-raised / chalk / ash / flare | #141412 / #1c1c19 / #ecebe4 / #8f8b80 / #ff6a4d | `/live` dark set (ash 5.4:1, flare 6.5:1 on night) |
| berry | #8c2f39 | sample bakery site only |

Text-safe: ink on paper/sheet, paper on ink, graphite on paper/sheet, signal on paper/sheet, go on paper, chalk/ash/flare on night.

## Shape and spacing
- Radius: `rounded-md` for controls and cards, `rounded-lg` for the largest panels. No pill buttons.
- Sections on the landing page are separated by one mechanism: a full-width `border-rule` hairline, 96-144px vertical padding. The footer is the only ink block.
- Buttons 40-56px high; touch targets at least 32px.

## Motion
- CSS only, no GSAP dependency. `animate-rise` (520ms ease-out-quart) for entrances, `useInView` for scroll reveals, `animate-blink` for the live dot.
- Reduced motion: global rule in styles.css collapses animation to a 120ms fade; reveal classes use `motion-safe:`.

## Logo
Dial ring with the signal-red dot at its finger stop (`BrandMark`, `public/favicon.svg`).

## Do not
- Eyebrow labels above every heading, letter-in-a-circle logos, serif italic accent words, dot-grid backgrounds, fake browser chrome, invented stats.
