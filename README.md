<p align="center">
  <img src="assets/wayfarer-banner.webp" alt="Wayfarer: a spacecraft leaves the Sun beside a green road sign with the distances to Mercury, Venus and Neptune" width="100%" />
</p>

<p align="center"><a href="https://bytiagodev.github.io/wayfarer/"><strong>Leave the Sun</strong></a></p>

---

Every map of the solar system has to leave something out. Put all eight planets on a page and the distances between them become almost meaningless. Wayfarer keeps those distances intact.

You start near the Sun in a small ship, with every planet at its real distance. There's a lot of empty space between them, and crossing it takes time.

The throttle starts at around 30 km/s, the speed of a fast space probe. At that speed, Mercury is almost two weeks away and you can barely see anything moving. Push it further and you can eventually reach a thousand times the speed of light. At ten times light speed, Earth to Mars takes less than half a minute. Uranus to Neptune takes nine minutes.

When you reach a planet, the ship stops beside it. The planet is a NASA photograph, with a magnified view if it is small, and a card gives its real figures. **Next stop** flies you straight to the next planet if you'd rather not set the speed yourself.

The last stop is beyond Neptune, at the edge of the map. Out there, sunlight takes more than four hours to arrive.

## The distances are real

The map uses the same scale throughout: 35,000 km per pixel. The distances never change to make the journey shorter or the planets easier to reach.

A green road sign counts down the kilometres to the next two stops and to Neptune. Under it you can read how far you are from the Sun and how long sunlight takes to reach you. The line at the bottom shows the whole trip at true scale, with your place on it.

Planetary figures come from the NASA Planetary Fact Sheet. Moon counts come from JPL's list of moons recognised by the IAU, as of December 2026.

## A few things aren't

There are six departures from reality, all explained on the About page.

The planets are arranged in a line at their average distance from the Sun. In reality, they never line up like that.

They're also drawn much larger than they really are. At their actual sizes, the four small ones would be smaller than a pixel and Jupiter would be four pixels wide. Their relative sizes are preserved, though, so Jupiter is still eleven Earths wide.

The Sun is drawn at a third of its actual scale. At full size, it would reach most of the way to Mercury.

The ship, the Apollo 15 command ship, has no particular scale, and you can travel faster than light. Neither would work otherwise: at the speed of a real spacecraft, the journey would take years.

Some colours aren't what you would see. The Sun was photographed in ultraviolet and coloured afterwards, and the colours of Mercury, Venus and Neptune were changed to bring out detail.

## How it works

Everything is stored in kilometres from the Sun. Kilometres are only converted into pixels when something is drawn. The ship stays in place on screen; the world moves around it.

At maximum speed, a single frame can cover 30 million km, enough to jump straight past a planet. So Wayfarer can't simply check whether the ship is close to one. Instead, it looks one frame ahead and starts braking at the exact distance needed for an ease-out curve to bring the ship to a stop at its orbital position, whatever the current speed.

Speeds span seven orders of magnitude. The throttle easing, star drift and engine exhaust all use the logarithm of speed rather than its raw value.

## Running it

Serve the folder with any static file server and open it in a browser. The page uses JavaScript modules, which browsers won't load directly from a file.

The code is plain JavaScript, with one module for each part of the voyage under `src/`. No framework, no build step.

There are tests in `tests/` for the parts that need to work reliably: the scale calculations, making sure no planet can be skipped at any speed, and checking that every card shows exactly what the dataset says. They only need Node 20 or later. They also run on every push, and the site only deploys if they all pass.

```sh
npm test
```

## Credits

The photographs of the Sun, the planets and the ship are public domain, from NASA and its mission teams, and each is credited on the About page. The typeface is Overpass, based on the lettering of American road signs, under the SIL Open Font License.

---

<p align="center">
  <sub>Code under the <a href="LICENSE">MIT licence</a> · Built by <a href="https://bytiago.com/en/">Tiago Teixeira</a></sub>
</p>
