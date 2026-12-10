# AETHERFALL — cinematic space-saga site

An original space-opera landing site built with three.js. Everything moves and everything is procedural: no images, models or audio files are downloaded, so the site loads fast and there are no asset licences to worry about.

## What's in it
- **Opening + hyperspace jump**: title cards, a light-speed streak tunnel with letterbox bars, chromatic aberration and a white drop-out flash. "Make the jump" replays it, nav links jump between chapters, and fast scrolling stretches the stars.
- **Scroll-driven camera** that flies between set pieces: the ringed storm giant Orrath (procedural gas bands, a great storm, atmosphere, ring with the planet's shadow, a moon), the Warden fleet, the Emberblade and the Drift.
- **Original ships**: Lancer interceptors (forward-swept blade wings) and the Halcyon frigate (diamond spine, spinning habitat ring), with procedural hull panels, window lights, flickering engine flames and cannon bolts.
- **Emberblade**: click or tap to ignite, swing with mouse or finger (spring physics + motion-trail ghosts), five colours, real light cast on the hilt.
- **The Drift**: ~130 tumbling asteroids with collision physics. Shake the browser window on desktop, or tilt/shake a phone (DeviceMotion, with the iOS permission button). Tap to fire a shockwave.
- **Sound** (off by default, nav toggle): all synthesized with Web Audio — space drone, blade hum that bends with swing speed, ignition swoosh, cannon fire, rock knocks, hyperspace roar.
- **404.html**: "LOST" page over the shake-reactive drift.
- Cinematic post: bloom, ACES tone mapping, film grain, vignette.

## Files
- `index.html`, `404.html`, `css/style.css`
- `js/main.js` scene, camera path, ships, blade, drift physics, post-processing
- `js/shake.js` window-shake and device-motion input
- `js/sound.js` synthesized audio
- `vendor/` three.js r187 (MIT, see `vendor/THREE-LICENSE`)

## Run locally
It uses ES modules, so serve the folder rather than opening the file:

```
cd space-saga && python3 -m http.server 8000
```

Open http://localhost:8000. Add `?skipintro` to skip the opening. Device motion needs HTTPS on phones (GitHub Pages, Netlify, Vercel all work).

## Notes for selling / customising
- All names and lore (AETHERFALL, Velunis, Orrath, the Wardens, Emberblades) are original. Rename freely in `index.html`.
- The sign-up form is front-end only; hook it to Mailchimp, Formspree, Supabase or similar.
- Fonts come from Google Fonts (Cinzel, Rajdhani) with system fallbacks.
