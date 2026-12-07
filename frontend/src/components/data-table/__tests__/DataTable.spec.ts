import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h, type VNode } from 'vue'

import { Select } from '@/components/ui/select'

import DataTable from '../DataTable.vue'
import DataTablePagination from '../DataTablePagination.vue'
import type { DataTableColumn } from '../types'

interface Row {
  id: number
  name: string
  email: string
  total: number
}

const columns: DataTableColumn[] = [
  {
    key: 'name',
    label: 'Person',
    sortable: [
      { key: 'name', label: 'Name' },
      { key: 'email', label: 'Email' },
    ],
  },
  { key: 'total', label: 'Total', sortable: true, align: 'end' },
  { key: 'actions', label: 'Actions', hideLabel: true },
]

const rows: Row[] = [
  { id: 1, name: 'Sara', email: 'sara@example.com', total: 3 },
  { id: 2, name: 'Omar', email: 'omar@example.com', total: 5 },
]

type Slots = {
  [K in `cell-${string}`]?: (props: { row: unknown }) => VNode
} & { empty?: () => string }

function mountTable(props: Record<string, unknown> = {}, slots: Slots = {}) {
  return mount(DataTable, {
    props: { columns, rows, rowKey: (row: unknown) => (row as Row).id, ...props },
    slots,
  })
}

describe('DataTable', () => {
  it('renders rows with default cells and named cell slots', () => {
    const wrapper = mountTable(
      { caption: 'People' },
      { 'cell-actions': ({ row }) => h('button', `Edit ${(row as Row).name}`) },
    )

    const bodyRows = wrapper.findAll('[data-test="row"]')
    expect(bodyRows).toHaveLength(2)
    expect(bodyRows[0]?.text()).toContain('Sara')
    expect(bodyRows[0]?.text()).toContain('Edit Sara')
    expect(wrapper.find('caption').text()).toBe('People')
    expect(wrapper.get('[data-test="header-actions"] .sr-only').text()).toBe('Actions')
    expect(wrapper.get('[data-test="header-total"]').classes()).toContain('text-end')
  })

  it('marks the sorted column with aria-sort and emits sort keys', async () => {
    const wrapper = mountTable({ sort: { column: 'email', direction: 'desc' } })

    expect(wrapper.get('[data-test="header-name"]').attributes('aria-sort')).toBe('descending')
    expect(wrapper.get('[data-test="header-total"]').attributes('aria-sort')).toBe('none')
    expect(wrapper.get('[data-test="header-actions"]').attributes('aria-sort')).toBeUndefined()

    await wrapper.get('[data-test="sort-name"]').trigger('click')
    await wrapper.get('[data-test="sort-total"]').trigger('click')
    expect(wrapper.emitted('sort')).toEqual([['name'], ['total']])

    await wrapper.setProps({ sort: { column: 'total', direction: 'asc' } })
    expect(wrapper.get('[data-test="header-total"]').attributes('aria-sort')).toBe('ascending')
    expect(wrapper.get('[data-test="header-name"]').attributes('aria-sort')).toBe('none')
  })

  it('shows skeleton rows on the first load and dims stale rows afterwards', async () => {
    const wrapper = mountTable({ rows: [], loading: true, skeletonRows: 3 })

    expect(wrapper.findAll('[data-test="skeleton-row"]')).toHaveLength(3)
    expect(wrapper.get('[data-test="data-table"]').attributes('aria-busy')).toBe('true')
    expect(wrapper.get('[role="status"]').text()).toBe('Loading…')

    await wrapper.setProps({ rows })
    expect(wrapper.find('[data-test="skeleton-row"]').exists()).toBe(false)
    expect(wrapper.get('[data-test="data-table-body"]').classes()).toContain('opacity-60')
  })

  it('renders the empty slot when there are no rows', () => {
    const wrapper = mountTable({ rows: [] }, { empty: () => 'Nothing here' })

    expect(wrapper.get('[data-test="table-empty"]').text()).toBe('Nothing here')
  })

  it('shows an error with a retry button', async () => {
    const wrapper = mountTable({ error: true })

    expect(wrapper.get('[data-test="table-error"]').text()).toContain("Couldn't load this data.")
    expect(wrapper.find('[data-test="row"]').exists()).toBe(false)

    await wrapper.get('[data-test="retry"]').trigger('click')
    expect(wrapper.emitted('retry')).toHaveLength(1)
  })
})

describe('DataTablePagination', () => {
  const base = { page: 2, lastPage: 4, perPage: 15, total: 50, from: 16, to: 30 }

  it('shows the range and current page', () => {
    const wrapper = mount(DataTablePagination, { props: base })

    expect(wrapper.get('[data-test="range"]').text()).toBe('16–30 of 50')
    expect(wrapper.get('[data-test="page-of"]').text()).toBe('Page 2 of 4')
    expect(wrapper.get('nav').attributes('aria-label')).toBe('Pagination')
  })

  it('emits page changes from previous / next', async () => {
    const wrapper = mount(DataTablePagination, { props: base })

    await wrapper.get('[data-test="next"]').trigger('click')
    await wrapper.get('[data-test="prev"]').trigger('click')

    expect(wrapper.emitted('update:page')).toEqual([[3], [1]])
    expect(wrapper.get('[data-test="next"]').attributes('aria-label')).toBe('Go to next page')
  })

  it('disables next on the last page', () => {
    const wrapper = mount(DataTablePagination, { props: { ...base, page: 4, from: 46, to: 50 } })

    expect(wrapper.get('[data-test="next"]').attributes('disabled')).toBeDefined()
  })

  it('emits numeric page sizes', () => {
    const wrapper = mount(DataTablePagination, { props: base })

    wrapper.getComponent(Select).vm.$emit('update:modelValue', 25)
    wrapper.getComponent(Select).vm.$emit('update:modelValue', 'nope')

    expect(wrapper.emitted('update:perPage')).toEqual([[25]])
  })
})
