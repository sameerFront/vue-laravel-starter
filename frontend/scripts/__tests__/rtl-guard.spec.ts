import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { findPhysicalClasses, run } from '../rtl-guard'

describe('run', () => {
  let dir: string

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'rtl-guard-'))
    mkdirSync(join(dir, 'nested', '__tests__'), { recursive: true })
    mkdirSync(join(dir, 'node_modules'))
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => rmSync(dir, { recursive: true, force: true }))

  it('returns 0 when every scanned file is clean', () => {
    writeFileSync(join(dir, 'nested', 'Clean.vue'), '<div class="ms-4 pe-2">')
    writeFileSync(join(dir, 'notes.md'), '<div class="ml-4">')

    expect(run([dir])).toBe(0)
    expect(console.log).toHaveBeenCalledWith(expect.stringContaining('no physical-direction'))
  })

  it('returns 1 and reports each violation', () => {
    writeFileSync(join(dir, 'nested', 'Bad.vue'), '<div class="ml-4 text-right">')

    expect(run([dir])).toBe(1)
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining('ml-4'))
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining('2 physical-direction'))
  })

  it('skips __tests__ and node_modules folders and accepts single files', () => {
    writeFileSync(join(dir, 'nested', '__tests__', 'x.spec.ts'), "'ml-4'")
    writeFileSync(join(dir, 'node_modules', 'lib.js'), "'ml-4'")
    const file = join(dir, 'index.html')
    writeFileSync(file, '<html dir="ltr">')

    expect(run([dir, file])).toBe(0)
  })
})

const classesIn = (source: string) => findPhysicalClasses(source).map((v) => v.className)

describe('findPhysicalClasses', () => {
  it.each([
    'ml-4',
    'mr-2',
    'pl-0.5',
    'pr-px',
    '-ml-2',
    'left-0',
    'right-1/2',
    'md:pl-4',
    'hover:mr-[3px]',
    'text-left',
    'text-right',
    'float-right',
    'border-l',
    'border-r-2',
    'border-l-red-500',
    'rounded-l-lg',
    'rounded-tr',
    'data-[side=left]:left-0',
    '[&>svg]:mr-2',
    'group-data-[state=open]:pl-4',
  ])('flags %s', (cls) => {
    expect(classesIn(`<div class="flex ${cls} gap-2">`)).toEqual([cls])
  })

  it.each([
    'ms-4',
    'me-2',
    'ps-1',
    'pe-2',
    'start-0',
    'end-4',
    'text-start',
    'border-s',
    'rounded-e-lg',
  ])('allows logical utility %s', (cls) => {
    expect(classesIn(`<div class="${cls}">`)).toEqual([])
  })

  it('ignores non-directional utilities behind arbitrary variants', () => {
    expect(
      classesIn('<div class="data-[side=left]:slide-in-from-right-2 [&>svg]:size-4">'),
    ).toEqual([])
  })

  it('allows explicit rtl: and ltr: variants', () => {
    expect(classesIn('<i class="ltr:ml-2 rtl:mr-2 md:rtl:left-0">')).toEqual([])
  })

  it('ignores prose and unrelated words', () => {
    expect(classesIn('<p>Swipe left-handed or turn right-click off</p>')).toEqual([])
  })

  it('honours the rtl-guard-ignore comment', () => {
    expect(classesIn('<div class="ml-4"> <!-- rtl-guard-ignore -->')).toEqual([])
  })

  it('reports line and column', () => {
    expect(findPhysicalClasses('a\n<div class="pl-4">')).toEqual([
      { line: 2, column: 13, className: 'pl-4' },
    ])
  })

  it('finds classes in script strings', () => {
    expect(classesIn("const cls = cond ? 'mr-2' : `pl-3`")).toEqual(['mr-2', 'pl-3'])
  })
})
