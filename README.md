# WatermarkX

Browser-based video watermark remover and adder. 100% private — nothing leaves your device.

## Features

- **Remove watermarks** — draw selection boxes over any region, choose removal method (inpainting, blur, pixelate, solid fill)
- **Add watermarks** — drag to position, full font/size/opacity/color controls
- **Select Mode** — video plays normally; enter Select Mode to pause and draw regions
- **Privacy-first** — all processing in-browser, no uploads

## Quick Start

```bash
npm install
npm run dev
```

Open http://localhost:3000

## Build for Production

```bash
npm run build
# Output goes to /dist — deploy that folder anywhere
```

## Deploy Options

### Netlify (drag & drop)
1. Run `npm run build`
2. Drag the `dist/` folder to https://app.netlify.com/drop

### Vercel
```bash
npm i -g vercel
vercel
```

### Netlify CLI
```bash
npm i -g netlify-cli
netlify deploy --prod --dir=dist
```

### GitHub Pages
```bash
# In vite.config.js, set base: '/your-repo-name/'
npm run build
# Push dist/ to gh-pages branch
```

### Docker / any static host
The `dist/` folder after build is plain HTML+JS+CSS — serve it with any static file server:
```bash
npx serve dist
```

## Tech Stack

- React 18
- Vite 5
- CSS Modules
- No external UI libraries
