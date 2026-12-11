# English classroom sample · § 351, figure 304

11 December 2026. Prepared for owner review in `review/en-351-classroom`, based on `4eb30f7`. [Private preview](https://kiselev-351-classroom-review.astralriver256.chatgpt.site) · [Teacher guide](https://kiselev-351-classroom-review.astralriver256.chatgpt.site/#teacher-guide). Open `en/interactive/index.html` from a checkout to use the construction offline. The book and source links require an internet connection.

## Changes

- `en/interactive/index.html` adds an English interface for the published § 351 activity, a 12-minute guide (218 words in its four teaching paragraphs), a source list, attribution, the licence and an AI disclosure.
- `en/interactive/lesson.css` styles the English heading, proof prompt, teacher guide and credits on top of the existing site and interactive styles.
- `en/interactive/figure-305.webp` reproduces the complete redrawn figure from PDF p. 15, cropped to remove the surrounding text. The English guide uses it for the last step of § 352.
- `interactive/reader.js` reads the three dynamic messages for § 351 from the lesson when provided and uses the page language for numbers. The existing Russian strings remain the defaults. Both interfaces run the same SVG drawing and Euclidean geometry code.
- This review records the sources, tests and editorial decision. The change set is confined to this activity and its shared reader.

## Editorial and mathematical check

| Source | What was checked |
| --- | --- |
| [Kiselev, 23rd edition, 1914](https://drive.google.com/file/d/15fGgHPdC0FHXas6DdVGb1mWXPEHhRKuG/view), printed pp. 275–276, DjVu leaves 286–287 | Both leaves rendered from the project master. In fig. 304, planes P and Q meet along AB. CD in P and CE in Q are perpendicular to AB at C and determine R. The rotating line and plan view are modern additions. |
| [Published Russian Book I, p. 14](https://rockyversus.github.io/kiselev/assets/kiselev-stereometry-book-1.pdf#page=14) and [p. 15](https://rockyversus.github.io/kiselev/assets/kiselev-stereometry-book-1.pdf#page=15) | Both pages inspected. § 352 uses fig. 305, AA₁, B, plane P and an arbitrary MN through B. Once AN = A₁N is established, triangles ABN and A₁BN are congruent by SSS. At B their equal adjacent angles sum to 180°. The guide asks pupils to supply this last inference. The printed AD = A₁D₁ on p. 276 has an editorial footnote in the modern PDF. The activity does not transcribe that passage. |
| [Published Russian interactive](https://rockyversus.github.io/kiselev/interactive/#p351) | The public HTML and reader matched the base checkout byte for byte. The downloaded Book I PDF matched the repository copy. SHA-256 of that PDF: `3d1823c2cf33db423195146ddbfcbdaa1428b84deb818d58cf9b63850950a33e`. |

The 181 integer settings from 0° through 180° were checked against the 3D model and the English readout. Each rotating direction is a unit vector in R through C, orthogonal to AB. The two given directions are distinct. Settings 0° and 180° describe the same unoriented line. At 45° and 153° it lies on CD and CE, respectively. At 102° only the projections of the moving line and AB lie on the same screen line. AB is seen end-on in the plan view.

## Interaction and presentation

- Chromium, 320, 390, 820 and 1440 CSS pixels. Checked the original HTML and the self-contained preview. No horizontal overflow at these widths, including with both source figures expanded. Visually reviewed the narrow and wide layouts and both textbook figures. The opening question precedes the slider on a phone.
- Phone sizes used touch emulation, including dragging the range and tapping a one-degree button. Desktop controls were exercised with the arrow keys, Home and End. End-stop buttons disable correctly. The measured angle is hidden until the reader opens “Check my prediction”.
- Checked direct entry, reload and in-page navigation to the activity and teacher guide. The historical page, published PDF, English introduction, Russian activity, tagged TikZ source and CC licence responded over HTTPS. The PDF links target the pages verified above.
- With JavaScript disabled, the original figure, prediction question, proof figure, PDF link and teacher guide were available. Russian regression checks covered the 90° reveal and coincidence messages in § 351, the 35° state in § 347, and the 4/5 lengths in § 405. No uncaught script errors were observed in these tests.

## Review decision

**4/5 — ready for owner acceptance.** The highest-value work was distinguishing rotation within R from the angle with AB, explaining the change of labels at § 352 and giving an English-speaking class a usable final proof question. The book, Russian activity and historical sequence remain the references. During review the crop of fig. 305 was widened to include the full boundary of the plane.

The 12 minutes are a lesson plan estimate. There was no classroom trial, physical-handset test or Safari test. Cost: 0 ₽. Publication on the main site awaits owner acceptance.
