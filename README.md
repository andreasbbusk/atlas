# Atlas — The Goldilocks Paradox

Atlas is a 21-scene desktop journey from Earth to the outer solar system. It follows one question across the Sun, eight planets and two icy moons. How can oceans survive where sunlight barely reaches?

## Run locally

Use Node.js 24.11+ LTS or 26+ and npm. The npm scripts use the project-local Vite+ CLI. For live rendering, open the dev server URL in a desktop browser with WebGPU enabled. Use localhost or HTTPS.

```sh
npm ci
npm run dev
```

To preview the production build, run `npm run build` followed by `npm run preview`. Deploy the contents of `dist/` at the site root so the asset paths resolve.

## Explore

| Input | Action |
| --- | --- |
| Mouse wheel or trackpad | Fly one scene forward or back per gesture |
| Arrow keys | Step directly between scenes |
| Home / End | Jump to the opening or closing scene |
| Double-click or F | Toggle the centred planet view and measurements |
| Escape | Return to the story |
| Drag the planet | Rotate it in the live renderer |
| Pause button | Pause rotation and star drift |

Each chapter has a shareable URL fragment, such as `#venus`. Reduced motion disables star drift, starts rotation paused and switches directly between camera positions. Without WebGPU, the tour uses still views and shows the parent planets in the moon chapters.

## Tests

Run `npm test` to type-check, build and run the Node test suite. The browser tests use Playwright with an installed copy of Google Chrome and require WebGPU for the live rendering checks.

- `node --test tests/flight.test.mjs` checks the camera paths without a browser.
- `node --test tests/tour.test.mjs` runs against an existing production build. It checks scroll stops, star drift, focus mode, chapter links, keyboard controls and the reduced-motion fallback with WebGPU disabled.

## Flight paths

[Lenis](https://github.com/darkroomengineering/lenis) tracks scroll in [App.vue](src/App.vue). Each scene spans 1,150 CSS pixels. A wheel gesture commits to one adjacent scene at 23% of an interval. Lenis completes the flight in 1.05 seconds. The next gesture requires both arrival and 220 ms of wheel silence. Smaller movements settle back after 140 ms without input.

The spheres and Saturn’s ring plane are computed in the shader. Each camera mark in [journey.ts](src/core/journey.ts) defines a projected centre, radius and lighting angle. The paths are composed for the story. They do not reconstruct orbital positions.

- Earth opens below the frame. The camera follows the horizon as it pulls away to reveal the globe.
- When the story stays on a planet, the camera banks around the same sphere. Between planets, the nearby world leaves through its nearest side while the next approaches from a distant point across the frame.
- Europa and Enceladus enter from opposite sides of the orbital plane as Jupiter and Saturn clear the reading area. The path test checks projected separation at 1,000 intervals per transition, including the full outer radius of Saturn’s rings.
- The final approach brings Earth back to the centre above the closing paragraph.

## Rendering and sources

- [Europa mosaic](https://astrogeology.usgs.gov/search/map/europa_voyager_galileo_ssi_global_mosaic_500m) by USGS Astrogeology, using Galileo and Voyager imagery. [Enceladus mosaic](https://science.nasa.gov/photojournal/map-of-enceladus/) by NASA/JPL/Space Science Institute, cropped and resized. The shader adds colour to both monochrome maps.
- [Anybody](public/fonts/anybody-OFL.txt) and [Onest](public/fonts/onest-OFL.txt) are bundled under the SIL Open Font License.
- [Motion and vgpu](https://motion.dev/docs/vgpu) animate the WGSL shader in `src/core/planet.wgsl`. It intersects viewing rays with a sphere and Saturn's ring plane.
- Planet, ring and Milky Way maps by [Solar System Scope](https://www.solarsystemscope.com/textures/), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Some maps were resized and recompressed. The stills in `public/views` include custom lighting, atmospheric effects and compositing.
- The [NASA planetary fact sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/) and [NASA Science](https://science.nasa.gov/solar-system/) inform the chapter data. The tour uses equatorial planet diameters and rounded orbital periods. Rotation speeds, lighting, map positions and scale are illustrative. Venus shows surface relief through its cloud cover.
- Visual reference and chapter structure inspired by [Goldilox Paradox](https://andreasbusk.dk/works/goldilox-paradox) and [Interstellar](https://interstellar-project.vercel.app/).
