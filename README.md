# Piotr Żabówka

[Polski](https://piotr.zabowka.pl/) · [English](https://piotr.zabowka.pl/en/)

An interactive CV that follows a career in software engineering through an evolving universe. Scroll from hot plasma to a spiral galaxy, a planetary system and the collapse of a massive star. The index jumps directly to a chapter. Open **CV** for the printable résumé.

![Light bending around a black hole in the closing sequence](assets/frames/wide26.webp)

## Build

Use Node.js 24 and npm. The site runs as static HTML, CSS and JavaScript. Fonts and images are served locally.

```sh
npm ci
npm run build
npm run offline
npx playwright install chromium
npm test
```

Serve `dist/` at the root of a static host. To read the CV without a server, open either file in `offline/`. Each contains both languages, the renderer and all fallback images. Set `CHROMIUM` to an existing browser executable to use it in the tests.

## How it works

- The build renders both language versions from `src/content/`. The scroll positions in `timeline.js` connect the text to a continuous camera path. Career dates and cosmological time are independent.
- `src/main.js` coordinates playback, navigation, viewport changes and keyboard input. The panel, sound and closing typography live in `src/ui/`.
- `src/graphics/world.js` combines Three.js particles and GLSL. The early universe and stellar evolution are artistic scenes. The black hole uses a Schwarzschild spacetime with G = c = M = 1. The renderer tabulates light paths using fourth-order Runge–Kutta integration and samples them in the fragment shader. The camera falls radially from rest at infinity. The disc emission, palette and motion of the letters are stylized.
- Without WebGL 2 the browser crossfades adjacent WebP frames. Run `npm run frames` to regenerate the two sets after changing the shaders. The web build loads frames on demand.
- Reduced motion pauses automatic animation. Sound starts only after a click. Page Up, Page Down, Home, End and the arrow keys navigate the story. Escape closes an open panel.

## Analytics and deployment

Analytics are optional. For production, set `POSTHOG_HOST` to the project's HTTPS ingestion origin and `POSTHOG_KEY` to its public client token in an ignored `.env.local` file. Only client configuration belongs in the build. The offline version and preview hosts never send events.

On the production domain, PostHog counts page views, language changes, CV opens, print button clicks and the first arrival at the finale. A random identifier lasts for one page load. The site sends the page path, language and referring domain, excludes query strings, and respects Do Not Track and Global Privacy Control. It uses no analytics cookies, persistent identifiers or session recordings. The privacy policy (`/prywatnosc/`, `/en/privacy/`, text in `src/content/privacy.js`) is linked from the CV and About the animation panels. It lets visitors turn analytics off, keeps that choice in `localStorage` and sends no events itself. It promises that PostHog stores no IP addresses and keeps events for 12 months, so the PostHog project needs **Discard client IP data** on and a one-year events retention. Update the policy and its date when the data or providers change.

GitHub Actions runs the browser tests and numerical checks. To publish from an authenticated Cloudflare account, run the following from the repository root.

```sh
npm run release
npm run offline
npm test
npx wrangler pages deploy dist --project-name=piotr-zabowka --branch=main
```

## License

The code and generated scenes are available under the [MIT License](LICENSE). Please replace the personal details and portrait when adapting the site. The bundled fonts and Three.js retain their respective licenses, included in the web build at `/licenses.txt` and embedded in each offline file.
