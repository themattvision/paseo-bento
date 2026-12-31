<p align="center"><img src="assets/icon.png" width="96" alt=""></p>
<h1 align="center">Bento</h1>
<p align="center">Your Paseo plugins, neatly packed.</p>

https://github.com/themattvision/paseo-bento/raw/main/assets/trailer-en.mp4

![Plugins grouped as tiles in the Paseo sidebar](assets/tiles.png)

```bash
paseo plugin add themattvision/bento
```

Or straight from this repository:

```bash
paseo plugin add git:themattvision/paseo-bento
```

What it does, the languages it speaks and its limits are in [OVERVIEW.md](OVERVIEW.md).

## Development

```bash
npm install
npm run typecheck
npm test
paseo plugin install "$PWD"
```

`client/disposizione.ts` is the layout model and geometry, pure and tested. `client/altri.tsx` turns the rows of other plugins into tiles, reading the page in `client/web.ts` and the React tree of the phone apps in `client/nativo.ts`. `client/pannello.tsx` draws the panel, `client/trascinamento.tsx` handles dragging, `client/testi.ts` holds the translations. Code comments are in Italian.

## Credits

Rounded shapes by [figma-squircle](https://github.com/phamfoo/figma-squircle) (MIT), included in `client/figma-squircle`.
Trailer built with [Remotion](https://www.remotion.dev) and the [Cinetic](https://github.com/Leonxlnx/cinetic) kit (MIT). Percussion from [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) and [Body percussion](https://github.com/sfzinstruments/body_percussion) (CC0).

MIT © Matteo Zampieri
