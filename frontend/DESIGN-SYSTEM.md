# Instamoments design system

[Foundations](https://www.figma.com/design/Un0SpBXPpx6gjwR3ATjEmf/Untitled?node-id=5-2) · [Components](https://www.figma.com/design/Un0SpBXPpx6gjwR3ATjEmf/Untitled?node-id=5-3) · [Flows](https://www.figma.com/design/Un0SpBXPpx6gjwR3ATjEmf/Untitled?node-id=5-4)

The Figma collections use the name **Instaframe**. Use **Instamoments** in the product and English for all interface copy. Keep photography prominent, use Fraunces for headings and reserve the gradient for the main action in each step.

This reference covers 28 desktop/mobile screen pairs and 24 additional vibe states. The measurements below are in Figma pixels. Token values come from the file. Component names and responsive behavior are implementation recommendations.

## Local catalog

Check motion in UI → Dialog, Button and TextLink. Open the dialog twice, hold and release an enabled button, then hover or tab to the link. With reduced motion enabled, the dialog opens immediately, the button stays in place and the underline appears without a transition.

Run `pnpm --filter frontend storybook` from the workspace root and open [Storybook](http://127.0.0.1:6006). Both application servers can stay offline. The preview loads fonts from Google Fonts.

- Foundations shows colors, typography, spacing and radii.
- UI documents each shared component. Use Controls to change props and Accessibility to inspect the rendered example.
- Examples → Controls → Interactive combines the controls in a working demo.

Keep each control in a PascalCase folder under `src/components/ui`. For example, `Button/` contains `Button.tsx`, `Button.test.tsx`, `Button.stories.tsx` and `index.ts`. Consumers import from `@/components/ui/Button` through the folder's public exports. Local tests and stories import from `./Button`.

Keep composed examples in `src/stories`. Run `pnpm --filter frontend test` separately for behavior checks.

| Source under `frontend/src/`               | Usage                                                                                                                                                                                     |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `styles/colors.css`                        | Use semantic utilities such as `bg-canvas`, `text-ink`, `border-control-border` and `bg-brand-gradient`.                                                                                  |
| `styles/fonts.ts`, `styles/typography.css` | Apply `type-display`, `type-editorial`, `type-title`, `type-subtitle`, `type-body`, `type-action`, `type-caption` or `type-index` independently of heading level.                         |
| `styles/geometry.css`                      | Use the spacing step, `min-h-target`, `rounded-track`, `rounded-control`, `rounded-nav`, `rounded-card`, `rounded-confirm`, `rounded-dialog`, `rounded-chip` and `backdrop-blur-overlay`. |
| `components/ui/`                           | Shared native controls. Use an explicit submit type for form actions, associate errors with their fields and give radio groups a legend.                                                  |

Try an invalid email, then correct it. Toggle read status. Open the sample confirmation and press Escape to verify focus returns to the trigger. Confirm clearing, then restore the sample. Use arrow keys to filter swatches and choose All to recover the full palette.

## Color

Each row maps a primitive `palette/<name>` to the matching `color/<name>` alias unless noted. Components should consume the semantic role. The last column describes recommended use.

| Name           | Value   | Use                                                           |
| -------------- | ------- | ------------------------------------------------------------- |
| canvas         | #F7F6F2 | Page background                                               |
| paper          | #FFFFFF | Cards and dialogs                                             |
| ink            | #25212B | Primary text                                                  |
| muted          | #5D5566 | Secondary text and metadata                                   |
| rule           | #DFDAE3 | Decorative dividers                                           |
| accent         | #CC1065 | Selected states and primary actions                           |
| wash           | #FFF0E7 | Tinted surfaces                                               |
| disabled       | #EBE8ED | Disabled surfaces                                             |
| danger         | #A12C32 | Errors and destructive actions                                |
| alert          | #FBEDEF | Error backgrounds                                             |
| dark           | #241830 | Dark surfaces                                                 |
| control-border | #8F8695 | Field outlines. Primitive only, no matching alias in the file |

The primary button uses a horizontal gradient from accent at 0% to #CC4B00 at 100%. The orange stop is a literal in Figma. Keep it in the gradient definition until it needs a separate role.

Calculated contrast against paper is 5.48:1 for accent and 4.59:1 for the orange endpoint. Check the rendered gradient under text, especially on hover. The rule color gives only 1.37:1 against paper. Use control-border (3.49:1) when the outline identifies a field.

## Typography

Use the English role names below in code. Tracking is absolute, in px. Preserve negative tracking on Fraunces headings and positive tracking on the small index label.

| Role      | Family   | Weight | Size | Line height | Tracking |
| --------- | -------- | -----: | ---: | ----------: | -------: |
| Display   | Fraunces |    400 |   64 |          68 |       -3 |
| Editorial | Fraunces |    400 |   48 |          52 |     -1.8 |
| Title     | Fraunces |    400 |   36 |          40 |     -1.1 |
| Subtitle  | Fraunces |    400 |   26 |          31 |    -0.55 |
| Body      | Inter    |    400 |   15 |          22 |        0 |
| Action    | Inter    |    600 |   14 |          20 |        0 |
| Caption   | Inter    |    500 |   12 |          17 |        0 |
| Index     | Inter    |    600 |   11 |          16 |      1.5 |

The source Fraunces styles use WONK 1 and SOFT 0. Inter uses upright text. Check font loading and line wrapping with English copy. Heading levels follow document structure independently of visual size.

## Spacing, shape and effects

The 16 semantic variables use the pattern `space/<pixels>`.

```text
0  4  8  12  16  20  24  28  32  40  44  48  56  64  72  80
```

At a 16px root size, Figma space/16 equals 1rem. With Tailwind's default quarter-rem unit this corresponds to p-4, not p-16. Keep measured exceptions such as the 6px chip gap local to the component.

| Element                           | Observed radius |
| --------------------------------- | --------------: |
| Progress track                    |               4 |
| Button, field, activity indicator |               8 |
| Navigation item                   |               9 |
| Feed card                         |              12 |
| Delete confirmation               |              16 |
| Desktop publication dialog        |              20 |
| Vibe chip                         |              22 |

Use circular geometry for square avatars. Keep the observed 18px background blur on modal backdrops. No drop-shadow scale was found in the inspected screens. These measurements come from layers, not named radius or elevation variables.

## Responsive layout

Compare the [desktop feed](https://www.figma.com/design/Un0SpBXPpx6gjwR3ATjEmf/Untitled?node-id=5-8) and [mobile feed](https://www.figma.com/design/Un0SpBXPpx6gjwR3ATjEmf/Untitled?node-id=5-35).

| Feed measurement       | Desktop          | Mobile                                |
| ---------------------- | ---------------- | ------------------------------------- |
| Reference viewport     | 1440 × 980       | 390 × 844                             |
| Navigation             | 248 wide sidebar | 58 high header and 74 high bottom bar |
| Reading area width     | 1192             | 390                                   |
| Content wrapper width  | 1080             | 390 with 20 side gutters              |
| Heading and card width | 674              | 350                                   |
| Filter width           | 1016             | 350                                   |
| Card padding           | 24               | 16                                    |
| Card inner width       | 624              | 316                                   |
| Main section gap       | 24               | 16                                    |
| Gap between cards      | 20               | 20                                    |

Center the post column independently of the wider desktop filter. Keep the feed fluid on narrow screens. Allow horizontal scrolling within the filter row and keep focused options visible. The viewport widths are reference sizes. Choose the navigation breakpoint by testing when the sidebar and content stop fitting together.

Compare the [desktop preview](https://www.figma.com/design/Un0SpBXPpx6gjwR3ATjEmf/Untitled?node-id=5-11) and [mobile preview](https://www.figma.com/design/Un0SpBXPpx6gjwR3ATjEmf/Untitled?node-id=5-38). The desktop dialog measures 972 × 547 with 28px padding. Its columns are 500 and 400 wide with a 16px gap. The mobile sheet measures 390 × 796 with 16px padding and a 12px gap between stacked sections. Allow scrolling when content grows or the keyboard opens.

## Component contracts

| Component         | Source states and implementation notes                                                                                                                    |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Button            | Primary, secondary, focus, disabled and error. Primary height 44, secondary 46. The desktop create action uses 20px horizontal and 12px vertical padding. |
| TextField         | Default, focus, error and disabled. Height 46, focus stroke 2. Keep a persistent label and associate the inline error with the input.                     |
| ActivityIndicator | Read and unread. Pair the color change with a visible marker and an accessible state description.                                                         |
| FilterChip        | Height 44, horizontal padding 10, gap between chips 6. Keep icon and text visible. The selected state needs a visual marker and a programmatic state.     |
| Dialog            | Keep focus inside the open dialog, provide an accessible name, support Escape and return focus to the trigger.                                            |

Place reusable controls in `src/components/ui/` and shared navigation in `src/components/layout/`. Keep the feed filter in `src/features/feed/` and the publishing selector in `src/features/posts/`. Create each component only when the product uses it.

### Vibes

Use Food, Travel, Nature, Pets, Cars and Architecture. The feed starts on All. Publishing requires exactly one category and never offers All. Keep the chosen category when replacing a photo or retrying an upload.

| Flow         | Desktop                                                                                   | Mobile                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Feed filters | [Six states](https://www.figma.com/design/Un0SpBXPpx6gjwR3ATjEmf/Untitled?node-id=27-121) | [Six states](https://www.figma.com/design/Un0SpBXPpx6gjwR3ATjEmf/Untitled?node-id=27-1092) |
| Publishing   | [Six states](https://www.figma.com/design/Un0SpBXPpx6gjwR3ATjEmf/Untitled?node-id=28-124) | [Six states](https://www.figma.com/design/Un0SpBXPpx6gjwR3ATjEmf/Untitled?node-id=28-485)  |

## Visual review checklist

- Compare the two reference sizes and intermediate widths. Check narrow screens, zoom and long English labels for clipping.
- Test keyboard focus, 44 × 44 minimum tap targets and reduced motion. Keep selection visible without animation.
- Check loading, empty, error, retry and success states. Keep upload progress and errors readable on mobile.
- Verify actual icons against the relevant layers before choosing assets. Some vibe symbols are text layers. Icon library, animation timing and breakpoint values remain open.
