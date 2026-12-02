# Wayfarer

**Space is mostly space.**

A 2D voyage from the Sun to the edge of the planets, with every distance at its true scale. Most maps of the solar system squeeze the planets together so they fit on a page. This one does not, which is why most of the trip is empty.

**Live:** https://bytiagodev.github.io/wayfarer/

![Wayfarer departing the Sun](assets/og/wayfarer-og.png)

## How to fly

| Control | Keyboard | On screen |
|---|---|---|
| Throttle up | `W` or `Up` | `+` |
| Throttle down | `S` or `Down` | `-` |
| Fly to the next stop | `N` | `Next stop` |
| Close a card | `Esc` | `×` |

The throttle runs from a real spacecraft speed (0.0001c, about 30 km/s) up to 1000 times the speed of light. Arriving near a planet brakes the ship into orbit and opens a card with its real data and a NASA image. The voyage ends at the edge of the map, past Neptune.

## What is real, and what is not

Every distance is real. The map uses one fixed scale, 35,000 km per pixel, from departure to the edge. The HUD always shows the true numbers: distance from the Sun, distance to the next stop, speed, and how old the sunlight is where you are.

Some compromises are needed to make it visible. They are disclosed on the About page:

- The planets sit in a line at their average distance from the Sun.
- The planets are enlarged, at correct sizes relative to each other.
- The Sun is drawn at a third of its size relative to the planets.
- The ship is not to any scale.
- You fly faster than light.

## How it works

- **World and screen are separate.** Every position is stored in kilometres from the Sun. The camera turns kilometres into pixels only at draw time (`src/camera.js`). The ship never moves on screen; the world moves past it.
- **Arrivals cannot be skipped.** At 1000c a single frame can cover 30 million km, more than many of the gaps. Instead of checking whether the ship is near a planet, the voyage looks one frame ahead and starts braking where an ease-out curve will stop the ship exactly at its orbit point (`src/arrival.js`).
- **Speed spans seven orders of magnitude.** Throttle easing, star motion and thruster glow all work on the logarithm of speed, so every step feels distinct (`src/throttle.js`).
- **No dependencies.** Plain HTML, CSS and JavaScript modules. No framework and no build step.

## Run locally

Serve the folder with any static file server and open `index.html`. For example:

```sh
npx serve .
```

Run the tests (Node 20 or later):

```sh
npm test
```

## Data and credits

- Planetary figures: [NASA Planetary Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/).
- Moon counts: [JPL list of IAU-recognized moons](https://ssd.jpl.nasa.gov/sats/discovery.html), as of December 2026.
- Planet images: public domain, courtesy of NASA and its mission teams. Individual credits and source links are on the About page and in `src/data/planets.js`.
- Typefaces: [IBM Plex Mono](https://github.com/IBM/plex) and [Instrument Sans](https://github.com/Instrument/instrument-sans), under the SIL Open Font License. Licence files are in `assets/fonts/`.

## License

The code is released under the [MIT License](LICENSE). The typefaces keep their SIL Open Font License, and the NASA images remain in the public domain.
