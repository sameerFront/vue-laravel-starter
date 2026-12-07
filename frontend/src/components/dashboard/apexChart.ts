/**
 * The ApexCharts Vue component with only what the dashboard uses (tree-shaken
 * core entry). Import it lazily (`defineAsyncComponent(() => import('./apexChart'))`)
 * so ApexCharts lands in its own chunk instead of the main bundle.
 */
import 'apexcharts/area'
import 'apexcharts/donut'
import 'apexcharts/features/legend'
import VueApexCharts from 'vue3-apexcharts/core'

export default VueApexCharts
