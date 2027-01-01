/** Values that describe the site itself. Engine numbers never live here. */
export const config = {
  siteName: 'VOLKSMOTOR',
  defaultEngine: 'blf',
  /** Highest speed of the rpm control. This is a control limit, not a redline. */
  maxControlRpm: 6000,
  /** Largest crank movement drawn in one frame, so the eye can follow it. */
  maxDegreesPerFrame: 30,
  limits: {
    trianglesHigh: 1_200_000,
    trianglesPhone: 350_000,
    drawCalls: 400,
    jsGzipKb: 350,
  },
} as const
