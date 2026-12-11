---
id: typography
title: Typography
---

Two roles, each with a Persian and a Latin pair: a serif and a naskh for headlines, with the feel of the hand and the book, and a sans for text and interface, clear and quiet. On the web, free stand-ins play the same roles.

## Families {#families}

The four families rendered on the web. The brand typeface used in design files is listed under each one.

:::type-specimen{fonts="en-serif, fa-serif, en-sans, fa-sans"}
:::

## Tester {#tester}

Pick a typeface, change size and weight with the sliders, and type anything you like.

:::type-tester
:::

## Hierarchy {#scale}

One scale for both languages, with two line heights: Persian needs more vertical room for its dots and teeth.

:::type-scale
:::

## Brand typefaces {#brand-fonts}

| Role | Latin | Persian |
|---|---|---|
| Display | Calluna | Gramophone |
| Text | Mozilla Text | Lahzeh |

Three of these four have no web licence, so use the brand typefaces **in design files** (Illustrator, Figma, Cinema 4D) and the free stand-ins **on the web**:

| Brand typeface | Web stand-in | Why |
|---|---|---|
| Calluna | Newsreader | An editorial serif with a similar feel; OFL |
| Gramophone | Markazi Text | Both are naskh-based; OFL |
| Lahzeh | Vazirmatn | A readable sans with many weights; OFL |
| Mozilla Text | Mozilla Text | Already OFL |

## Digits and mixed text {#digits}

- Persian text uses Persian digits (۱۲۳); English text uses Latin digits (123).
- Colour codes, CSS and technical values are always Latin: `#0F2027`.
- Persian digits differ from Arabic-Indic digits (٤٥٦); only Persian digits are allowed.
- A Latin word inside a Persian sentence renders in the brand's Latin typeface, not the Latin inside the Persian font.

## Rules {#rules}

:::rules
| Topic | Do | Don't |
|---|---|---|
| Emphasis in Persian | Heavier weight or colour | Italic or underline |
| Letter spacing | The font's default | Extra tracking in Persian |
| Persian alignment | Right-aligned | Justified, or stretched with kashida |
| Long headlines | Two or three short lines | One long full-width line |
| Mixing typefaces | Two families per page at most | Three or more |
:::

## Font licences {#license}

- Gramophone and Lahzeh (NoonFont): the desktop licence is free, but the web needs a separate Website/App licence. Their files must never be on the site or the public repository.
- Calluna: only the Regular weight is free; it allows web embedding with credit but not redistribution. Other weights are commercial.
- Mozilla Text and all web stand-ins: OFL-1.1, free for the web and redistribution.
