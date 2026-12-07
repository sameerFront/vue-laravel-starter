import { defineAsyncComponent } from 'vue'

/** ApexCharts loaded on demand, in its own chunk. Tests stub it as `ApexChart`. */
export const ApexChart = defineAsyncComponent(() => import('./apexChart'))
