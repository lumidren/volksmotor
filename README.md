# VOLKSMOTOR

**Every modern VW engine, part by part, in 3D.**

Status: the first engine is complete and can be used on a local computer. It is not published as a website yet.
The speed has not been measured on a computer with a graphics card, and nothing has been tested on a real phone.

![The engine in the car](docs/shots/phase-7-in-the-car.jpg)
![Every piece apart](docs/shots/phase-7-every-piece.jpg)
![Fire, fuel spray and smoke in the cylinders](docs/shots/phase-7-fire.jpg)

## The idea

Open an engine in the browser, run it, slice it open and take it apart down to the bare block. Click any part to see what it does, what fails on it and which cars use it.

- **Take it apart:** pull the engine apart down to every bolt, ring, clip, pin and chain link, or take parts off one by one
- **Start it:** starter, idle and revs, with sound that is worked out from the crank angle
- **See inside:** x-ray and a movable cut, also while it runs, with spark, flame, fuel spray and smoke
- **Follow the flows:** air, fuel, oil, coolant and exhaust gas inside their passages
- **Look it up:** what every part does, known faults, cars and workshop data, each with its source

## First engine: 1.6 FSI, code BLF

| | |
|---|---|
| Layout | Inline 4, 16 valves, double overhead cam, direct injection |
| Displacement | 1598 cc |
| Bore x stroke | 76.5 x 86.9 mm |
| Compression | 12:1 |
| Power | 85 kW (116 PS) |
| Torque | 155 Nm at 4000 rpm |
| Cam drive | Chain |

One engine gets finished completely first. The others follow to the same standard.

## Run it on your computer

You need Node.js 22.12 or newer.

```bash
npm ci
npm run dev
```

The first start takes about half a minute, because the model is built from code. `npm run check` runs all tests.

## Accuracy

The model is built from published dimensions, not from factory data. Most sizes of the outside parts are estimated, and
the site marks them as estimated. Values that no source confirms say "Not confirmed". Some facts come from a document
about the related engine BAG and are labelled that way. Flames, smoke, flow speed, sound and the engine bay are made for
the eye and the ear; they are not measured. Always check the official repair manual before working on a car.

## Made with

Three.js and three-mesh-bvh (MIT), Barlow (SIL Open Font License). For building only: Vite, Vitest, TypeScript, ESLint,
manifold-3d and meshoptimizer. All shapes, textures and sounds are made in code.

## Not affiliated with Volkswagen

This is an independent fan project. Volkswagen and VW are trademarks of Volkswagen AG, used here only to describe the engines covered.
