# Asmit Kumar Roy, portfolio

A single page where 650 3D blocks spell my name, then rebuild into a new shape for each section as you scroll. Built with Three.js, GSAP and Vite.

## Run it

```sh
npm install
npm run dev      # http://localhost:5173
npm test         # checks the shapes against the numbers on the page
npm run build    # static site in dist/
```

## Where things are

| File | What it holds |
|---|---|
| `index.html` | All the text. Each section's `data-shape` picks its block shape. |
| `src/shapes.js` | The block shapes and the background colour of each scene |
| `src/stage.js` | The Three.js scene that moves blocks between shapes |
| `src/main.js` | Smooth scrolling, heading animations and the pixelated portrait |
| `src/contact.js` | The contact form, sent through Web3Forms |
| `public/` | Resume PDF and photo |

Several shapes are drawn from real figures, such as 20 towers for 20 modules. If a number in `index.html` changes, update `src/shapes.js` and `shapes.test.js` too.

The page still reads normally without WebGL, and motion is reduced for visitors who ask their system for that.
