import { configureAxe } from 'vitest-axe'

// axe probes <canvas> (icon-ligature detection); jsdom only logs "Not implemented"
// for it. Answer "no 2D context" quietly, which axe handles.
HTMLCanvasElement.prototype.getContext = () => null

/**
 * axe-core tuned for jsdom. Only rules that cannot work without a real browser
 * are switched off; everything else (WCAG A/AA + best practices) runs.
 *
 * - `color-contrast`: jsdom doesn't load Tailwind's CSS or compute colours, so
 *   contrast can't be measured here (check it in the browser instead).
 */

export const axe = configureAxe({
  rules: {
    'color-contrast': { enabled: false },
  },
})

/**
 * For a page or widget mounted on its own, outside the app shell (which
 * provides the banner/navigation/main landmarks). The shell itself is tested
 * with `region` on.
 */
export const OUTSIDE_SHELL: Parameters<typeof axe>[1] = {
  rules: { region: { enabled: false } },
}
