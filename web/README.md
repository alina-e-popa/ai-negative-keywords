# The participant page

One page for alinapopa.ro, in the same style as the Quiet the Noise pages. Plain HTML, CSS
and vanilla JavaScript: no build step, no framework, nothing sent to a server.

| File | What it is |
|---|---|
| `index.html` | The page |
| `style.css` | Brand tokens and layout, all scoped under `.ank` |
| `script.js` | The clickable Sheet demo and the business context builder. The page reads fine without it |
| `how-it-works.png` | The mind map, exported from `docs/how-it-works.excalidraw` |

## Putting it live

Upload the four files to the same folder, e.g. `alinapopa.ro/ai-negative-keywords/`.
`index.html` loads `style.css`, `script.js` and `how-it-works.png` by relative path.

**Pasting into a WordPress block instead:** paste everything between `<body>` and `</body>`,
load `style.css` and `script.js` on that page, and upload the image. Some editors strip
`<script>` tags from custom HTML blocks; if the checkboxes or the Copy button do nothing,
that is why.

**The GitHub buttons** point to `github.com/alina-e-popa/ai-negative-keywords`. They 404
until the repository is public.

**If you edit the mind map,** export it again as `how-it-works.png` into both `docs/` and here.
