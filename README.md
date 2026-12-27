# bran.host

`npm run dev` to preview, `npm run build` to make `dist/`.

- **Write a note:** add `src/content/notes/my-title.md` with `title` and `date` at the top. The file name becomes the link.
- **Add a project:** add `src/content/projects/name.md`. Copy an existing one and pick a free `freq`.
- **Add a song:** put the MP3 in `public/songs/`, then set `song: /songs/name.mp3` and `songTitle: Name` in the project.
- **Use a photo:** put it in `public/art/`, then replace `drawing` with `image: /art/name.jpg`.
- **Add a pedal:** add `src/content/pedals/name.md`. Its sound needs its own circuit in `src/scripts/pedals.js`.
- **Repaint the 666:** change the colours in `tools/paint.mjs`, then run `node tools/paint.mjs`.
