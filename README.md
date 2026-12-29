# Atlas — The Goldilocks Paradox

Atlas is an interactive film about one question: why is Earth the one that kept its oceans? It follows real missions, rendered live in the browser: Venera 13 down to the ground of Venus, Perseverance to a rock in a dry river valley on Mars, and Cassini to the shadow of Saturn, where it looked back at us. It shows the zone between too hot and too cold once, then flies straight from world to world. It never runs for more than about 40 seconds before it waits for one press: cut the parachute over Venus, take a picture there, bring the water back to Mars, fire the laser, fly in among the ice of Saturn’s rings, find Earth, fly home. When it ends, a map of all eight planets opens.

The film is drawn with WebGPU. A browser or device without it gets a short message asking for a better one. There is no lesser version.

## Run locally

Use Node.js 24.11+ LTS or 26+ and npm. The npm scripts use the project-local Vite+ CLI. For live rendering, open the dev server URL in a desktop browser with WebGPU enabled. Use localhost or HTTPS.

```sh
npm ci
npm run dev
```

To preview the production build, run `npm run build` followed by `npm run preview`. Deploy the contents of `dist/` at the site root so the asset paths resolve.

## Controls

| Input                                               | Action                                                                                                                                                                                            |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Press anywhere, Space, Enter or a turn of the wheel | Carry out the act on screen                                                                                                                                                                       |
| Move the pointer, or drag on a touch screen         | Look around a little while the story waits. Among the ice of the rings, look around freely. The rover looks your way, and the picture and the laser aim where you point                           |
| Arrow keys, Page Up / Down                          | Previous or next act                                                                                                                                                                              |
| Space between acts, or the pause button             | Pause. The ring shows how far the story has come                                                                                                                                                  |
| Home / End                                          | Opening or ending                                                                                                                                                                                 |
| Read about the rover                                | On Mars, before leaving for Saturn. A short and a long version. Words with a target turn the camera to that part of the rover, and the arm reaches out to the rock, Escape or the cross goes back |
| Explore the map                                     | From the ending. Leaving the map returns there                                                                                                                                                    |
| On the map                                          | Choose a world to fly there. Drag turns, wheel or pinch zooms, Escape goes back. Venus and Mars can be landed on                                                                                  |

## How it is built

The picture is a function of one number: the film's time in seconds. Four folders, and each depends only on those above it.

| Folder                   | Job                                                                                                                                     |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| [src/story](src/story)   | What happens. Orbits, camera moves, lines, acts and machines, as plain functions of time. It knows nothing of browsers and runs in Node |
| [src/render](src/render) | Draws one moment. Takes a `Frame` and nothing else                                                                                      |
| [src/map](src/map)       | The solar system as a map. The same worlds, moves and landings, with the viewer at the controls                                         |
| [src/film](src/film)     | Plays the story. The clock, the acts, the pointer and the words                                                                         |

[Atlas.vue](src/Atlas.vue) shows the film, or the message when it cannot be drawn.

**The story.** [timeline.ts](src/story/timeline.ts) puts five shots on one clock. Each file in [shots](src/story/shots) holds one: its lines, its effects, the moments it waits, and a few camera moves. A move follows one subject by a few plain numbers. [join.ts](src/story/join.ts) joins two moves about a spot both can see, so the camera never doubles back. [scene.ts](src/story/scene.ts) says what stands where at a given second.

**The renderer.** [renderer.ts](src/render/renderer.ts) draws a frame in this order: the world from space, the ground, the last few frames folded together into a sharp full-size picture, bloom, and the grade.

- [space.ts](src/render/space.ts) draws worlds, rings, orbits and the sky. [venus.ts](src/render/venus.ts), [mars.ts](src/render/mars.ts) and [rings.ts](src/render/rings.ts) draw the places the film goes down to: two landings, and the ice of Saturn’s rings. All have the shape of `Ground` in [ground.ts](src/render/ground.ts), and the renderer treats them alike.
- [shaders](src/render/shaders) mirrors that: one folder per place. What several of them share is in `lib`. WGSL modules can share functions, but only the entry file may hold bindings.
- A scene is drawn at 45 to 60% of the screen's pixels, and [history.ts](src/render/history.ts) rebuilds the rest over time. [quality.ts](src/render/quality.ts) lowers that share when frames run long.
- Maps load for the world in view and the ones beside it, and are freed after. They upload in strips, so they never stall the picture.

**The film.** [Film.vue](src/film/Film.vue) holds the frame loop and connects the parts. [player.ts](src/film/player.ts) is the clock and the acts, [gaze.ts](src/film/gaze.ts) looks around while the story waits, and [answers.ts](src/film/answers.ts) is what the pointer touches: the rover's head and the laser. [article.ts](src/film/article.ts) is the text to read on Mars, and [reader.ts](src/film/reader.ts) takes the camera from the story to the parts it speaks of, and back.

To work on one moment, open `#venus`, `#mars`, `#saturn` or `#home`. In the console `story(300)` holds an exact second, and `story(300, true)` plays on from it.

### Rules

- `npm run check` formats and lints. No source file is longer than 300 lines, and a test holds that.
- A world is named by its name, never by a number.
- Before and after a change to a shader, run `npm run frames` with nothing else running. It prints frame times at the heaviest moments. They should stay at the refresh rate of the screen.

## What is real

The ground underfoot is scanned from real sand and stone by [Poly Haven](https://polyhaven.com), all CC0:

- Venus: “Rocky Terrain”, in `venus_ground.webp` and `rock_tone.webp`.
- Mars sand: `red_laterite_soil_stones`, in `sand_ground.webp` and `sand_tone.webp`.
- The Moon’s heights: NASA’s [CGI Moon Kit](https://svs.gsfc.nasa.gov/4720), resized to `moon_height.webp`.
- Loose stones: `namaqualand_boulder_03`, `namaqualand_boulder_05`, `moon_rock_01`, `moon_rock_03`, `moon_rock_04` and `rock_09`, reduced and packed in `public/models/rocks.bin.gz`, `rock_paint.webp` and `rock_shape.webp`.

Jezero crater comes from the maps made to land Perseverance, published by [USGS and NASA](https://astrogeology.usgs.gov/search/map/mars_2020_terrain_relative_navigation_ctx_dtm_mosaic) in the public domain:

- `jezero_height.webp` and `jezero_photo.webp` cover 41 km, from the CTX mosaics at 20 m and 5 m.
- `delta_height.webp` and `delta_photo.webp` cover the 10 km around the delta, from the HiRISE mosaics at 1 m and 25 cm, reduced to 5 m and 2.5 m. Gaps are filled from CTX.
- Heights are true to scale. They sit in the red and green channels: `(256 × red + green) × step − 2900 m`, with a step of 0.5 m and 0.25 m. The files must stay lossless.
- Ground finer than the photographs repeats the crater’s own texture at a smaller size, then scanned sand.
- The lake stands at −2400 m, near the level of the crater’s outlet.

`mars_region.webp` (24° wide, Viking colour mosaic MDIM 2.1) and `mars_near.webp` (4° wide, THEMIS infrared mosaic) fill in the way down. Both come from the [USGS Astrogeology map service](https://planetarymaps.usgs.gov/) in the public domain.

The rover is [NASA’s Perseverance model](https://github.com/nasa/NASA-3D-Resources), reduced to 110,000 triangles in `public/models/rover.bin.gz` with its paint in `rover_paint.webp`. Venera 13 is built by [tools/venera](tools/venera) from photographs of the real probe and its museum copies: `node tools/venera/build.mjs` writes `public/models/venera.bin.gz` in under a minute. The sky is NASA’s [Deep Star Maps 2020](https://svs.gsfc.nasa.gov/4851), reduced to `milky_way.webp`. The shader takes out its grey background and draws the bright stars, which do not follow a star catalogue. Each world leans as far as it really does, and Saturn, Jupiter, Uranus and Neptune are as flattened as they really are.

The rock is “Cheyava Falls”, found in July 2024 in Neretva Vallis. Its [spots](https://www.jpl.nasa.gov/news/nasas-perseverance-rover-scientists-find-intriguing-mars-rock/) are millimetres across and drawn larger here. Atmosphere depth and the brightness of the outer worlds are exaggerated. The Sun grows [about 10% brighter](https://phys.org/news/2015-02-sun-wont-die-billion-years.pdf) in a billion years, and [one climate model](https://www.sciencedaily.com/releases/2013/12/131216142310.htm) has the oceans gone by then. The lightning on Venus, the rover’s exact path and speed, the sky over the lake on Mars and the shapes of the ring ice are imagined.

## Tests

`npm test` runs everything. The browser tests use Playwright with an installed copy of Google Chrome and need WebGPU.

- `npm run test:unit` takes about a second and needs no browser. It checks that each picture matches its words, that every camera move is smooth and stays above the ground, that the worlds stand where they should, and that a slow machine gives up pixels before motion.
- `npm run test:e2e` type-checks, builds, and plays the film and the map in Chrome. An error or warning on the page fails the test.

## Other sources

- The Atlantic in the first and last picture, `earth_near.webp`, is one day seen by the NOAA-20 satellite, 25 November 2023, from [NASA’s Global Imagery Browse Services](https://www.earthdata.nasa.gov/engage/open-data-services-software/earthdata-developer-portal/gibs-api). It covers 70° W to 10° E and 15° S to 40° N, at 64 pixels to a degree.
- Planet and ring maps by [Solar System Scope](https://www.solarsystemscope.com/textures/), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Some were resized and recompressed.
- Heights on Mars from orbit: [MGS MOLA topography](https://pds-geosciences.wustl.edu/missions/mgs/megdr.html) from NASA's Planetary Data System. `megt90n000eb.img` was averaged in 2×2 blocks, shifted by 180° to line up with the colour map, and encoded from −6 to +6 km in an 8-bit PNG.
- Figures from the [NASA planetary fact sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/) and [NASA Science](https://science.nasa.gov/solar-system/).
- The typeface is [Satoshi](https://www.fontshare.com/fonts/satoshi) by the Indian Type Foundry, under the [ITF Free Font License](https://www.fontshare.com/licenses/itf-ffl). That licence does not allow the file in a public repository, so `npm install` fetches it with [tools/font.mjs](tools/font.mjs).
- Inspired by [Goldilox Paradox](https://andreasbusk.dk/works/goldilox-paradox) and [Interstellar](https://interstellar-project.vercel.app/).
