/**
 * ApexCharts option builders for the dashboard. Pure apart from reading the
 * theme's CSS variables, so they can be unit tested (jsdom gets the fallbacks).
 *
 * RTL: ApexCharts has no option to run a category x-axis right → left
 * (`yaxis.reversed` flips values vertically; there is no `xaxis.reversed`).
 * So in RTL we reverse the categories *and* the series data together
 * (`orderForDirection`) and move the y-axis to the right with `yaxis.opposite`.
 * Time then flows right → left, as Arabic readers expect.
 */
import type { ApexOptions } from 'apexcharts'

import type { RoleName } from '@/types/permissions'

export type Direction = 'ltr' | 'rtl'
export type ChartTheme = 'light' | 'dark'

export interface ChartPalette {
  series: [string, string, string, string, string]
  foreground: string
  muted: string
  border: string
  surface: string
  fontFamily: string
}

/** Used where CSS isn't loaded (unit tests) or a variable is missing. */
const FALLBACK: Record<ChartTheme, ChartPalette> = {
  light: {
    series: ['#2563eb', '#0d9488', '#f59e0b', '#db2777', '#7c3aed'],
    foreground: '#0a0a0a',
    muted: '#737373',
    border: '#e5e5e5',
    surface: '#ffffff',
    fontFamily: 'inherit',
  },
  dark: {
    series: ['#60a5fa', '#2dd4bf', '#fbbf24', '#f472b6', '#a78bfa'],
    foreground: '#fafafa',
    muted: '#a1a1a1',
    border: 'rgba(255, 255, 255, 0.1)',
    surface: '#171717',
    fontFamily: 'inherit',
  },
}

/** Reads the chart palette from the CSS variables of the current theme. */
export function readChartPalette(theme: ChartTheme): ChartPalette {
  const fallback = FALLBACK[theme]
  if (typeof document === 'undefined') return fallback

  const rootStyle = getComputedStyle(document.documentElement)
  const read = (name: string, otherwise: string) =>
    rootStyle.getPropertyValue(name).trim() || otherwise

  return {
    series: fallback.series.map((color, index) =>
      read(`--chart-${index + 1}`, color),
    ) as ChartPalette['series'],
    foreground: read('--foreground', fallback.foreground),
    muted: read('--muted-foreground', fallback.muted),
    border: read('--border', fallback.border),
    surface: read('--card', fallback.surface),
    // The body font follows the locale (IBM Plex Sans Arabic for `ar`).
    fontFamily: getComputedStyle(document.body).fontFamily.trim() || fallback.fontFamily,
  }
}

/** Puts time-ordered data in reading order: oldest at the start edge of the axis. */
export function orderForDirection<T>(items: readonly T[], dir: Direction): T[] {
  return dir === 'rtl' ? [...items].reverse() : [...items]
}

interface BaseInput {
  dir: Direction
  theme: ChartTheme
  formatNumber: (value: number) => string
  reducedMotion?: boolean
  palette?: ChartPalette
}

function baseOptions(input: BaseInput, palette: ChartPalette): ApexOptions {
  return {
    chart: {
      background: 'transparent',
      fontFamily: palette.fontFamily,
      foreColor: palette.muted,
      parentHeightOffset: 0,
      toolbar: { show: false },
      zoom: { enabled: false },
      animations: {
        enabled: !input.reducedMotion,
        speed: 400,
        animateGradually: { enabled: false },
        dynamicAnimation: { enabled: false },
      },
    },
    theme: { mode: input.theme },
    tooltip: { theme: input.theme, style: { fontFamily: palette.fontFamily } },
    states: { active: { filter: { type: 'none' } } },
  }
}

export interface SignupsChartInput extends BaseInput {
  /** Formatted x labels, oldest first (reordered here for RTL). */
  labels: string[]
}

export function signupsChartOptions(input: SignupsChartInput): ApexOptions {
  const palette = input.palette ?? readChartPalette(input.theme)
  const base = baseOptions(input, palette)
  const rtl = input.dir === 'rtl'
  const color = palette.series[0]

  return {
    ...base,
    chart: { ...base.chart, type: 'area', sparkline: { enabled: false } },
    colors: [color],
    dataLabels: { enabled: false },
    stroke: { curve: 'smooth', width: 2 },
    fill: {
      type: 'gradient',
      gradient: { shadeIntensity: 1, opacityFrom: 0.35, opacityTo: 0.02, stops: [0, 95, 100] },
    },
    markers: { size: 0, hover: { size: 4 } },
    grid: {
      borderColor: palette.border,
      strokeDashArray: 4,
      xaxis: { lines: { show: false } },
      padding: { left: 8, right: 8 },
    },
    xaxis: {
      type: 'category',
      categories: orderForDirection(input.labels, input.dir),
      tickAmount: 6,
      tickPlacement: 'on',
      axisBorder: { show: false },
      axisTicks: { show: false },
      labels: { rotate: 0, hideOverlappingLabels: true, style: { colors: palette.muted } },
      tooltip: { enabled: false },
      crosshairs: { stroke: { color: palette.border } },
    },
    yaxis: {
      opposite: rtl,
      min: 0,
      forceNiceScale: true,
      decimalsInFloat: 0,
      labels: {
        style: { colors: palette.muted },
        formatter: (value: number) => input.formatNumber(Math.round(value)),
      },
    },
    tooltip: {
      ...base.tooltip,
      x: { show: true },
      y: { formatter: (value: number) => input.formatNumber(value) },
    },
    legend: { show: false },
  }
}

export interface RolesChartInput extends BaseInput {
  /** Translated role names, in `ROLE_ORDER`. */
  labels: string[]
  totalLabel: string
  total: number
}

export const ROLE_ORDER: readonly RoleName[] = ['admin', 'manager', 'user']

export function rolesChartOptions(input: RolesChartInput): ApexOptions {
  const palette = input.palette ?? readChartPalette(input.theme)
  const base = baseOptions(input, palette)
  const format = (value: unknown) => input.formatNumber(Number(value))

  return {
    ...base,
    chart: { ...base.chart, type: 'donut' },
    labels: input.labels,
    colors: palette.series.slice(0, input.labels.length),
    dataLabels: { enabled: false },
    // Slice gaps in the card colour.
    stroke: { width: 2, colors: [palette.surface] },
    legend: {
      position: 'bottom',
      horizontalAlign: 'center',
      fontFamily: palette.fontFamily,
      labels: { colors: palette.foreground },
      markers: { size: 6, offsetX: 0 },
      itemMargin: { horizontal: 8, vertical: 4 },
      formatter: (
        name: string,
        opts?: { seriesIndex: number; w: { globals: { series: number[] } } },
      ) => (opts ? `${name}: ${format(opts.w.globals.series[opts.seriesIndex])}` : name),
    },
    plotOptions: {
      pie: {
        expandOnClick: false,
        donut: {
          size: '68%',
          labels: {
            show: true,
            name: { show: true, fontFamily: palette.fontFamily, color: palette.muted, offsetY: -4 },
            value: {
              show: true,
              fontFamily: palette.fontFamily,
              fontSize: '24px',
              fontWeight: 600,
              color: palette.foreground,
              offsetY: 6,
              formatter: format,
            },
            total: {
              show: true,
              showAlways: true,
              label: input.totalLabel,
              fontFamily: palette.fontFamily,
              color: palette.muted,
              formatter: () => input.formatNumber(input.total),
            },
          },
        },
      },
    },
    tooltip: { ...base.tooltip, fillSeriesColor: false, y: { formatter: format } },
  }
}
