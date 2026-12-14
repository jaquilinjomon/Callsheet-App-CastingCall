# Call Sheet

A tiny call sheet for a film shoot: shoot day, scenes and cast, shown in time order.

- Saves in your browser. No sign-in, no server.
- "Share link" puts the whole sheet inside the URL, so it opens on any phone. It is a snapshot: send a new link after changes.
- Paste scenes as `number, description, time`. This is a plain parser, not AI.

## Run

Open `index.html`. No install or build.

## Test

    node --test

## Files

- `sheet.js`: sorting, parsing, share-link encoding (tested)
- `app.js`: forms, rendering, saving
- `index.html`, `style.css`: layout, phone and print styles

## Limits

- One shoot day.
- Times after midnight sort to the top.
- Anyone with a share link can read the names in it.
