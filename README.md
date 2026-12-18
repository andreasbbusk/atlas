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
| Mouse wheel or trackpad | Scroll continuously through the story |
| Arrow keys | Step through the story |
| Home / End | Jump to the opening or closing scene |
| Click or tap a world | Explore that planet, moon or the Sun |
| Explore button, double-click or F | Centre the featured world and show measurements |
| Slider in Explore | Move the light across the globe or simulate a solar eclipse. Still views offer zoom instead |
| Escape | Return to the story |
| Drag a planet or moon | Rotate it in the live renderer. Use focus mode during the two Earth sequences |
| Pause button | Pause rotation, solar flares and star drift |

The 21 scenes span 26 scroll steps. In “A narrow strip of light”, scroll from Earth’s current orbit to a more distant orbit, then closer to the Sun. Sunlight follows the inverse-square law, with Earth’s mean orbital distance set to 1 AU. The sunrise grows into the next scene. In “After sunset”, scrolling reveals infrared colours based on latitude and cloud texture. On Venus the cloud deck gives way to the terrain below. On Mars water fills the northern lowlands and recedes. All four sequences reverse with scroll. Ice cover and thermal colour are illustrations, not climate predictions.

Scrolling and keyboard navigation keep the URL clean. Existing links such as `#venus` still open their chapter and the app then clears the fragment. Reduced motion disables star drift, starts rotation paused and switches directly between camera positions. Without WebGPU, the tour switches between still views, including the night side of Earth, the northern ocean on Mars and both moons.

## Tests

Run `npm test` to run both suites. The browser tests use Playwright with an installed copy of Google Chrome and require WebGPU for the live rendering checks.

- `npm run test:unit` runs in under a second without a browser or build. It checks the camera paths, chapter links, passages, still views, reading fades, story lighting and the texture cache.
- `npm run test:e2e` type-checks and builds, then runs `tests/tour.test.mjs` against the production build. It checks scroll momentum, dragging, star drift, focus mode, chapter links, keyboard controls and the reduced-motion fallback with WebGPU disabled.

## Flight paths

[Lenis](https://github.com/darkroomengineering/lenis) tracks scroll in [useTour.ts](src/composables/useTour.ts). Each scroll step spans 1,150 CSS pixels. Lenis smooths wheel and trackpad motion and queues at most 36% of a scene ahead of the camera. Reversing direction clears that momentum. Small scrolls keep their position. Vertical touch swipes scroll the page, including over planets.

The spheres and Saturn’s ring plane are computed in the shader. Each shot in [journey.ts](src/core/journey.ts) carries its own link id, passages, still views and transition style, and each body in [bodies.ts](src/core/bodies.ts) its maps and disc sizes. The shader receives story timing as uniforms, so shots can be added or reordered without changing it. Each camera mark defines a projected centre, radius, lighting angle, longitude and pitch. Rotation stays within roughly six degrees of the chosen longitude. Dragging turns the globe freely and scrolling releases the manual offset. Portrait screens place the scene above the text. The paths are composed for the story. They do not reconstruct orbital positions.

- Earth opens below the frame. The camera follows the horizon as it pulls away to reveal the globe.
- When the story stays on a planet, the camera banks around the same sphere. Between planets, the nearby world leaves through its nearest side while the next approaches from a distant point across the frame.
- Europa and Enceladus enter from opposite sides of the orbital plane as Jupiter and Saturn clear the reading area. The path test checks projected separation at 1,000 intervals per transition, including the full outer radius of Saturn’s rings.
- The final approach brings Earth back to the centre above the closing paragraph.

## Rendering and sources

- Mars uses [MGS MOLA topography](https://pds-geosciences.wustl.edu/missions/mgs/megdr.html) from NASA’s Planetary Data System. The 16 pixels per degree file `megt90n000eb.img` was averaged in 2×2 blocks, shifted by 180° to align with the colour map and encoded from −6 to +6 km in an 8-bit PNG. The shader fills low terrain to −2.5 km relative to the Martian datum and uses the Earth cloud texture for illustrative mist. The [lake at Jezero](https://science.nasa.gov/mission/mars-2020-perseverance/science-highlights/) is established. The [northern ocean](https://ntrs.nasa.gov/citations/20230001221) remains a hypothesis. The waterline uses present terrain and is not a reconstruction of an ancient coast.
- Venus uses the Solar System Scope cloud and surface maps. The reveal illustrates how [radar sees through Venus’s clouds](https://science.nasa.gov/image-detail/venus-2/).

- [Europa mosaic](https://astrogeology.usgs.gov/search/map/europa_voyager_galileo_ssi_global_mosaic_500m) by USGS Astrogeology, using Galileo and Voyager imagery. [Enceladus mosaic](https://science.nasa.gov/photojournal/map-of-enceladus/) by NASA/JPL/Space Science Institute, cropped and resized. The shader adds colour to both monochrome maps and illustrates the [south polar jets on Enceladus](https://science.nasa.gov/resource/ocean-inside-saturns-moon-enceladus/). Moon measurements come from NASA’s [Europa](https://science.nasa.gov/jupiter/jupiter-moons/europa/europa-facts/) and [Enceladus](https://science.nasa.gov/saturn/moons/enceladus/) pages.
- [Anybody](public/fonts/anybody-OFL.txt) and [Onest](public/fonts/onest-OFL.txt) are bundled under the SIL Open Font License.
- [Motion and vgpu](https://motion.dev/docs/vgpu) animate the WGSL shader in `src/core/planet.wgsl`. It intersects viewing rays with a sphere and Saturn's ring plane.
- Planet, ring and Milky Way maps by [Solar System Scope](https://www.solarsystemscope.com/textures/), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Mercury and Venus use 4K versions of the 8K surface maps. The Sun shader samples the same map at three scales for surface detail and stretches a band around the edge for the corona. Some maps were resized and recompressed. The stills in `public/views` include custom lighting, atmospheric effects and compositing.
- The [NASA planetary fact sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/) and [NASA Science](https://science.nasa.gov/solar-system/) inform the chapter data. The tour uses equatorial planet diameters and rounded orbital periods. Rotation speeds, lighting, map positions and scale are illustrative. Venus shows surface relief through its cloud cover.
- Visual reference and chapter structure inspired by [Goldilox Paradox](https://andreasbusk.dk/works/goldilox-paradox) and [Interstellar](https://interstellar-project.vercel.app/).
