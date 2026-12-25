# MIDNIGHT: A New Year Experience

Vite + Three.js. Needs Node 18+.

    npm install
    npm run dev
    npm run build && npm run preview

Vercel: import the GitHub repo, framework Vite, build `npm run build`, output `dist`. No vercel.json needed.

- `src/main.js` camera, scheduler, controls, quality presets
- `src/world.js` sky, moon, mountains, pond, flowers
- `src/fireworks.js` particle engine and lettering
- `src/audio.js` synthesized score and effects, local upload

Assets: the scene and sound are generated in code. There is no recorded orchestral track; use Upload music, or replace the synth in `audio.js`.

Not yet done: GLB flower models, lily-specific speckles/stamens, shadows, true mirror reflections, testing on real devices and listed widths.
