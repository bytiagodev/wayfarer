<p align="center">
  <img src="assets/og/wayfarer-og.png" alt="Wayfarer, a small ship leaving the Sun for empty space" width="100%" />
</p>

<p align="center"><a href="https://bytiagodev.github.io/wayfarer/"><strong>Leave the Sun</strong></a></p>

---

Every map of the solar system lies, because it has to. Fit eight planets on one page and the gaps between them shrink to almost nothing. Wayfarer does not shrink them. You start at the edge of the Sun in a small ship, every planet sits at its real distance, and most of the trip is black and empty. That is the point.

The throttle is how it sinks in. It starts at the speed of a real fast probe, about 30 km/s, where Mercury is two weeks away and nothing on screen seems to move. It tops out at a thousand times the speed of light. At ten times light speed, Earth to Mars takes under half a minute and Uranus to Neptune takes nine. Reaching a planet brakes the ship into orbit beside it and opens a card with its real figures, a NASA photograph and one fact worth knowing. **Next stop** flies you there instead, for anyone who wants the tour without the crossing. The voyage ends at the edge of the map, past Neptune, where the sunlight is more than four hours old.

## What is real

Every distance. The map keeps one scale from the first frame to the last, 35,000 km to a pixel, and the panel in the corner always tells the truth: how far you are from the Sun, how far the next stop is, how fast you are going in light speeds and in km/s, and how long the sunlight around you has been travelling. The planetary figures come from the NASA Planetary Fact Sheet, and the moon counts from JPL's list of moons recognised by the IAU, as of December 2026.

## What is bent

Five things, all said out loud on the About page. The planets sit in a line at their average distance from the Sun, because real ones are never in a row. They are drawn far larger than life, or they would be smaller than a pixel, but at the right sizes next to each other, so Jupiter really is eleven Earths wide. The Sun is shown at a third of that scale, since at full size it would reach most of the way to Mercury. The ship is not to any scale. And you fly faster than light, which nothing can, because at a real spacecraft's speed the trip takes years.

## How it holds together

Everything is stored in kilometres from the Sun. The camera turns kilometres into pixels only when something is drawn, and the ship never moves on screen; the world slides past it. At the top of the throttle a single frame covers 30 million km, more than many of the gaps, so arrivals never ask whether the ship is near a planet. The voyage looks one frame ahead and starts braking at the exact distance where an ease-out curve will stop it on its orbit point, at any speed. Speeds run across seven orders of magnitude, so the throttle easing, the drift of the stars and the glow of the engine all work on the logarithm of speed, and every step feels different from the last.

## Running it

Serve the folder with any static file server and open it in a browser; the page uses JavaScript modules, which browsers will not load straight from a file. The code is plain JavaScript, one module per part of the voyage under `src/`, with no framework and no build step.

The promises that matter have tests in `tests/`, which need nothing but Node 20 or later: that the scale math holds, that no planet can be skipped at any speed, and that every card shows exactly what the dataset says. Run `npm test`.

## Credits

The planet photographs are public domain, from NASA and its mission teams, and each one is credited with a link to its source on the About page. IBM Plex Mono and Instrument Sans are used under the SIL Open Font License. The ship was generated with AI.

---

<p align="center">
  <sub>Code under the <a href="LICENSE">MIT licence</a> · Built by <a href="https://bytiago.com/en/">Tiago Teixeira</a></sub>
</p>
