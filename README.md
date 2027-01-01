<p align="center">
  <a href="https://lumidren.github.io/volksmotor/"><img src="docs/readme/banner.jpg" alt="The 1.6 FSI engine, one half solid and the other half as x-ray" width="100%"></a>
</p>

<p align="center">
  <a href="https://lumidren.github.io/volksmotor/"><b>Open the engine</b></a>
  &nbsp;·&nbsp; <a href="#what-you-can-do">What you can do</a>
  &nbsp;·&nbsp; <a href="#the-engine">The engine</a>
  &nbsp;·&nbsp; <a href="#how-accurate-it-is">How accurate it is</a>
  &nbsp;·&nbsp; <a href="#run-it-on-your-computer">Run it yourself</a>
</p>

## Take it apart, down to the last pin

One slider pulls the whole engine apart: every bolt, ring, clip, pin and chain link. Or take parts off one by one.

<img src="docs/readme/take-apart.gif" alt="The engine comes apart into all its pieces and goes back together" width="100%">

## Start it and look inside

Starter, idle and revs, with sound worked out from the crank angle. Crank, pistons, valves, cams and chains move together.

<img src="docs/readme/running.gif" alt="X-ray view of the running engine with fire in the cylinders" width="100%">

## What you can do

<table>
  <tr>
    <td width="50%"><img src="docs/readme/car.jpg" alt="Engine bay with the bonnet up"><br><b>See it in the car</b><br>The first view is the one an owner knows: bonnet up, engine in place.</td>
    <td width="50%"><img src="docs/readme/fire.jpg" alt="Cut through the four cylinders with flame, smoke and fuel spray"><br><b>Cut it open</b><br>Move a cut through the engine, also while it runs. Spark, flame, fuel spray and smoke follow each stroke.</td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/readme/flows.jpg" alt="Lines for air, fuel, oil, coolant and exhaust gas in the x-ray view"><br><b>Follow the flows</b><br>Air, fuel, oil, coolant and exhaust gas, from a cold engine to a hot one with both thermostats open.</td>
    <td width="50%"><img src="docs/readme/part.jpg" alt="Details of the cam adjuster beside the x-ray view"><br><b>Click any part</b><br>What it does, how it works, known faults and workshop data, each with its source.</td>
  </tr>
</table>

## The engine

Volkswagen 1.6 FSI, engine code BLF

| | |
|---|---|
| Layout | Inline 4, 16 valves, double overhead cam, direct injection |
| Displacement | 1598 cc |
| Bore x stroke | 76.5 x 86.9 mm |
| Compression | 12:1 |
| Power | 85 kW (116 PS) |
| Torque | 155 Nm at 4000 rpm |
| Cam drive | Chain |

## Run it on your computer

You need Node.js 22.12 or newer.

```bash
npm ci
npm run dev
```

The first start takes about half a minute, because the model is built from code. `npm run check` runs all tests.

## How accurate it is

The model is built from published dimensions, not from factory data. Most sizes of the outside parts are estimated, and
the site marks them as estimated. Values that no source confirms say "Not confirmed". Some facts come from a document
about the related engine BAG and are labelled that way. Flames, smoke, flow speed, sound and the engine bay are made for
the eye and the ear; they are not measured. Always check the official repair manual before working on a car.

The speed has not been measured on a computer with a graphics card, and nothing has been tested on a real phone yet. The
page shows its own frames per second while the engine runs.

## Made with

Three.js and three-mesh-bvh (MIT), Barlow (SIL Open Font License). For building only: Vite, Vitest, TypeScript, ESLint,
manifold-3d and meshoptimizer. All shapes, textures and sounds are made in code.

## Not affiliated with Volkswagen

This is an independent fan project. Volkswagen and VW are trademarks of Volkswagen AG, used here only to describe the engines covered.
