# Hamkhooneh logo

Status: concept, picked for review on 2026-12-16. The live favicon and header mark are unchanged until Aryan approves it.

![Overview](overview.png)

## Idea

The h is an open door. The orange panel is the door swung open toward you, the dark arch is the door frame, and the space under the arch is the doorway. A new housemate (the door) and a home (the frame) together make the h of Hamkhooneh.

It is a letter first, so it still reads as an h at 16 px and in one colour. The door only shows at larger sizes, the way a good mark rewards a second look.

## Files

| File | Use |
|---|---|
| `wordmark-color.svg` | Main logo on light backgrounds. The first h is the door h, so there is no "h hamkhooneh" stutter. |
| `wordmark-white.svg` | Main logo on dark backgrounds or photos. |
| `wordmark-black.svg` | One colour: print and stamps. |
| `symbol-color.svg`, `symbol-black.svg`, `symbol-white.svg` | The h alone, where the name is already nearby. |
| `app-icon.svg` | App icon, favicon and WhatsApp avatar: dark tile, orange door, white frame. |

## Construction

- Grid 256. Door panel 46 wide; its top edge runs at 30 degrees and its bottom at 15 degrees, so it reads as a door in perspective.
- Frame: outer arch radius 74, counter radius 32, leg 42 wide. A 6 unit gap keeps door and frame as two parts.
- Colours: orange `#c2410c` (the app's one action colour) and ink `#15171a`. Both come from `DESIGN.md`.
- Wordmark: Figtree (SIL Open Font License, logo use allowed) at weight 680, outlined to paths, tracking -1%. No live text in any file.

## Checks run

- `svg_audit.py` from the logo-design skill: symbol 100/100. The wordmark scores 90/100 only because two of Figtree's own diagonals sit off a clean angle, which is expected for type.
- Rendered at 512, 64, 32 and 16 px; the door survives in the app icon at 16 px.
- In the wordmark, the door h is rebuilt on Figtree's own metrics: leg = Figtree stem, arch top = top of Figtree's n, door = 1.1 stems wide.
- Peer sheet against 4 exemplary library letterforms, and a library search for doors (1 hit, AWS API Gateway, not similar). This is not a trademark search.
- On dark backgrounds use the white versions: the ink frame disappears on black.

## Open items

- No trademark search has been done. Run one (Turkish Patent and Trademark Office, EUIPO, USPTO) before printing anything.

## Rebuild

`src/final.py` writes every SVG. It needs Python with `fonttools` and Figtree (`https://github.com/google/fonts/raw/main/ofl/figtree/Figtree%5Bwght%5D.ttf`):

```
python3 -m venv .venv && .venv/bin/pip install fonttools
.venv/bin/python src/final.py src Figtree.ttf <out-dir>
```
