# Immersive room prototype: Coding and Encryption Annex

A trial of the museum as a place to stand in rather than a page to scroll. Open
`prototype/codes.html`: the room's concept drawing (`assets/renders/codes.jpg`)
fills the screen, and the exhibits in it (the sign, the cipher disk, Friedman,
the Enigma, SIGABA, the timeline, the Fort Gordon panel and the film screen) can
be selected to step closer and read their placard.

Nothing else on the site changes. The museum (`index.html`) does not link here
yet, the page is `noindex`, and `tools/build-index.pl` does not read this folder.

## Where the content comes from

The placards are not copies. The page reads `rooms/96-codes.html` when it
opens and takes each exhibit's text from there, so edits to that room show up
here too. It also uses, unchanged:

- `css/codes.css` and `js/enigma.js`: the room's styles and the working Enigma replica
- `assets/renders/codes.jpg`, `assets/` photographs and `seal.png`
- `stories/*.html`: the films, played in a theater view

If a heading or block in `rooms/96-codes.html` is renamed or moved, check the
matching exhibit here (the `EXHIBITS` list in `proto.js` says which section or
heading each one reads).

## What's in it

| File | What it is |
|---|---|
| `codes.html` | The room: the picture, the exhibit hotspots, doorways, menu, map, placard and theater |
| `proto.css` | Its styles (a bottom sheet instead of a side panel on phones; respects reduced motion) |
| `proto.js` | Camera (drag, arrow keys, zoom to an exhibit), placards, the cipher disk, films, room sound and the "explored" stamp |

Room sound is on by default at a low level and starts on the first click or key
press (browsers don't allow sound before that); the speaker button turns it off
and remembers the choice. Progress ("3 / 8 explored") is kept in the browser
only.

## Trying it locally

Any static server from the repository root, for example
`python3 -m http.server 8000`, then open
http://localhost:8000/prototype/codes.html. Opening the file directly
(`file://`) won't work, because the page fetches `rooms/96-codes.html`.
