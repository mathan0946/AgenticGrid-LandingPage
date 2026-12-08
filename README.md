# AgenticGrid website

Marketing site for AgenticGrid: React + Vite, animated with `motion` and smooth-scrolled with `lenis`.
Black and lime only, matching the app.

## Run

```powershell
npm install
npm run dev        # http://localhost:4321
npm run build      # static site in dist/
```

## Point it at the platform

Every "Launch" button opens `VITE_PLATFORM_URL`. Copy `.env.example` to `.env` and set it to the
deployed AgenticGrid app. Until it is set, the buttons show an "in development" notice instead.

The build is a static site, so `dist/` can go on any static host.
