import { describe, expect, it } from 'vitest'

import {
  orderForDirection,
  readChartPalette,
  rolesChartOptions,
  signupsChartOptions,
} from '../chartOptions'

const labels = ['1 Dec', '2 Dec', '3 Dec']
const formatNumber = (value: number) => `n${value}`

type Formatter = (value: number) => string

describe('signupsChartOptions', () => {
  it('keeps the y-axis on the left and time left → right in LTR', () => {
    const options = signupsChartOptions({ dir: 'ltr', theme: 'light', labels, formatNumber })

    const yaxis = Array.isArray(options.yaxis) ? options.yaxis[0] : options.yaxis
    expect(yaxis?.opposite).toBe(false)
    expect(options.xaxis?.categories).toEqual(labels)
  })

  it('moves the y-axis to the right and reverses time in RTL', () => {
    const options = signupsChartOptions({ dir: 'rtl', theme: 'light', labels, formatNumber })

    const yaxis = Array.isArray(options.yaxis) ? options.yaxis[0] : options.yaxis
    expect(yaxis?.opposite).toBe(true)
    expect(options.xaxis?.categories).toEqual(['3 Dec', '2 Dec', '1 Dec'])
  })

  it('does not mutate the given labels', () => {
    signupsChartOptions({ dir: 'rtl', theme: 'light', labels, formatNumber })

    expect(labels).toEqual(['1 Dec', '2 Dec', '3 Dec'])
  })

  it('follows the theme', () => {
    const dark = signupsChartOptions({ dir: 'ltr', theme: 'dark', labels, formatNumber })
    const light = signupsChartOptions({ dir: 'ltr', theme: 'light', labels, formatNumber })

    expect(dark.theme?.mode).toBe('dark')
    expect(dark.tooltip?.theme).toBe('dark')
    expect(light.theme?.mode).toBe('light')
    expect(dark.colors).not.toEqual(light.colors)
  })

  it('hides the toolbar, formats y values per locale and honours reduced motion', () => {
    const options = signupsChartOptions({
      dir: 'ltr',
      theme: 'light',
      labels,
      formatNumber,
      reducedMotion: true,
    })

    const yaxis = Array.isArray(options.yaxis) ? options.yaxis[0] : options.yaxis
    expect(options.chart?.toolbar?.show).toBe(false)
    expect(options.chart?.animations?.enabled).toBe(false)
    const yFormatter = yaxis?.labels?.formatter as Formatter
    const tooltipY = options.tooltip?.y as { formatter: Formatter }
    expect(yFormatter(2.4)).toBe('n2')
    expect(tooltipY.formatter(5)).toBe('n5')
  })
})

describe('rolesChartOptions', () => {
  const input = {
    dir: 'ltr' as const,
    theme: 'light' as const,
    labels: ['Admin', 'Manager', 'User'],
    totalLabel: 'Total',
    total: 1234,
    formatNumber,
  }

  it('builds a donut with translated labels and a formatted total', () => {
    const options = rolesChartOptions(input)
    const donutLabels = options.plotOptions?.pie?.donut?.labels

    expect(options.chart?.type).toBe('donut')
    expect(options.labels).toEqual(['Admin', 'Manager', 'User'])
    expect(options.colors).toHaveLength(3)
    expect(donutLabels?.total?.label).toBe('Total')
    const totalFormatter = donutLabels?.total?.formatter as () => string
    const valueFormatter = donutLabels?.value?.formatter as (value: string) => string
    expect(totalFormatter()).toBe('n1234')
    expect(valueFormatter('7')).toBe('n7')
  })

  it('shows counts in the legend and follows the theme', () => {
    const options = rolesChartOptions({ ...input, theme: 'dark' })
    const legend = options.legend?.formatter as (name: string, opts?: unknown) => string

    expect(options.theme?.mode).toBe('dark')
    expect(legend('Admin', { seriesIndex: 1, w: { globals: { series: [1, 2, 3] } } })).toBe(
      'Admin: n2',
    )
    expect(legend('Admin')).toBe('Admin')
  })
})

describe('readChartPalette', () => {
  it('falls back to the built-in palette when CSS is not loaded', () => {
    const palette = readChartPalette('light')

    expect(palette.series[0]).toBe('#2563eb')
    expect(readChartPalette('dark').series[0]).toBe('#60a5fa')
  })

  it('prefers the CSS variables when present', () => {
    document.documentElement.style.setProperty('--chart-1', '#123456')

    expect(readChartPalette('light').series[0]).toBe('#123456')
  })
})

describe('orderForDirection', () => {
  it('reverses only for RTL and returns a copy', () => {
    const items = [1, 2, 3]

    expect(orderForDirection(items, 'rtl')).toEqual([3, 2, 1])
    expect(orderForDirection(items, 'ltr')).not.toBe(items)
    expect(items).toEqual([1, 2, 3])
  })
})
