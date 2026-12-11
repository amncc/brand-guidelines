---
id: typography
title: Typography
---

Two roles, each with a Persian partner: a serif or Naskh for headlines, a sans for text and interfaces.

## Brand fonts {#brand-fonts}

| Role | Latin | Persian |
|---|---|---|
| Display | Calluna | Gramophone |
| Body | Mozilla Text | Lahzeh |

Three of these four fonts have no web licence, so use the brand fonts **in design files** (Illustrator, Figma, C4D) and the free substitutes below **on the web**:

| Brand font | Web substitute | Why |
|---|---|---|
| Calluna | Newsreader | Close editorial serif feel; OFL |
| Gramophone | Markazi Text | Both are Naskh-based; OFL |
| Lahzeh | Vazirmatn | Legible sans with many weights; OFL |
| Mozilla Text | Mozilla Text | Already OFL |

## Families {#families}

:::type-specimen{fonts="en-serif, fa-serif, en-sans, fa-sans"}
:::

## Pairing and tester {#tester}

Edit the text and change the size with the slider. The third row is mixed text: Latin letters render in the brand's Latin font, not the Latin glyphs inside the Persian font.

:::type-tester{role="display"}
:::

:::type-tester{role="body"}
:::

## Hierarchy {#scale}

One scale for both languages with two line heights: Persian needs more vertical room for its dots and teeth.

:::type-scale
:::

## Digits and mixed text {#digits}

- Persian text uses Persian digits (۱۲۳); English text uses Latin digits (123).
- Colour codes, CSS and technical values always use Latin digits: `#0F2027`.
- Persian digits differ from Arabic-Indic digits (٤٥٦); only Persian digits are allowed.

## Do and don't {#do-dont}

:::do-dont
- Do: Emphasise Persian with weight or colour.
- Don't: Use italics or letter-spacing on Persian text.
- Don't: Justify Persian text or stretch words with tatweel (ـ).
:::

## Font licences {#license}

- Gramophone and Lahzeh (NoonFont): the desktop licence is free, but the web needs a separate Website/App licence. Their files must not go on the site or a public repository.
- Calluna: only the Regular weight is free; it allows web embedding with credit but not redistribution. Other weights are commercial.
- Mozilla Text and all web substitutes: OFL-1.1, free for web use and redistribution.
