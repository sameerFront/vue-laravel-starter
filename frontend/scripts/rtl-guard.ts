/**
 * RTL guard: fails when physical-direction Tailwind utilities are used.
 *
 * Use logical utilities instead (ms-/me-, ps-/pe-, start-/end-, text-start,
 * border-s, rounded-s ...). Classes behind an explicit `rtl:` or `ltr:` variant
 * are allowed, and a line can opt out with a `rtl-guard-ignore` comment.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { extname, join, relative } from 'node:path'

export interface RtlViolation {
  line: number
  column: number
  className: string
}

const VALUE = String.raw`(?:\d+(?:\.\d+)?|\d+\/\d+|px|full|auto|screen|\[[^\]\s]+\]|\([^)\s]+\))`
const SPACING = String.raw`(?:scroll-)?(?:ml|mr|pl|pr|left|right)-${VALUE}`
const BORDERS = String.raw`(?:border|rounded)-(?:l|r|tl|tr|bl|br)(?:-[\w.\[\]/%()-]+)?`
const EXACT = String.raw`(?:text|float|clear)-(?:left|right)`

// A variant is a plain name (`md`, `group-hover`, `@lg`) or contains an arbitrary
// bracket part (`data-[side=left]`, `[&>svg]`), each followed by `:`.
const VARIANT = String.raw`(?:[\w\-&@/.]|\[[^\]\s]*\])+:`

const PATTERN = new RegExp(
  String.raw`(?<=^|[\s"'\`{(,])((?:${VARIANT})*)!?-?(${SPACING}|${BORDERS}|${EXACT})(?=$|[\s"'\`},)!])`,
  'g',
)

export function findPhysicalClasses(source: string): RtlViolation[] {
  const violations: RtlViolation[] = []

  source.split(/\r?\n/).forEach((text, index) => {
    if (text.includes('rtl-guard-ignore')) return

    for (const match of text.matchAll(PATTERN)) {
      const variants = match[1] ?? ''
      if (/(^|:)(rtl|ltr):/.test(variants)) continue

      violations.push({ line: index + 1, column: (match.index ?? 0) + 1, className: match[0] })
    }
  })

  return violations
}

const SCANNED_EXTENSIONS = new Set(['.vue', '.ts', '.tsx', '.js', '.html', '.css'])

function collectFiles(dir: string): string[] {
  if (!statSync(dir).isDirectory()) return [dir]

  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) {
      return entry === '__tests__' || entry === 'node_modules' ? [] : collectFiles(path)
    }
    return SCANNED_EXTENSIONS.has(extname(path)) ? [path] : []
  })
}

export function run(roots: string[]): number {
  let count = 0

  for (const file of roots.flatMap(collectFiles)) {
    for (const v of findPhysicalClasses(readFileSync(file, 'utf8'))) {
      count++
      console.error(`${relative(process.cwd(), file)}:${v.line}:${v.column}  ${v.className}`)
    }
  }

  if (count > 0) {
    console.error(
      `\n✖ ${count} physical-direction class(es). Use logical utilities (ms-, pe-, start-, text-start ...).`,
    )
  } else {
    console.log('✔ RTL guard: no physical-direction classes found.')
  }

  return count > 0 ? 1 : 0
}

if (import.meta.main) {
  process.exit(run(process.argv.slice(2).length ? process.argv.slice(2) : ['src', 'index.html']))
}
