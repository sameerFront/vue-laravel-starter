import type { MessageSchema } from './en'

const ar: MessageSchema = {
  app: {
    name: 'قالب Vue + Laravel',
    tagline: 'الأساس جاهز، والميزات تُضاف مرحلةً بعد مرحلة.',
  },
  theme: {
    label: 'المظهر: {mode}',
    mode: {
      light: 'فاتح',
      dark: 'داكن',
      system: 'حسب النظام',
    },
  },
  locale: {
    label: 'اللغة',
    switchTo: 'English',
  },
  health: {
    title: 'حالة الخادم',
    checking: 'جارٍ الفحص…',
    error: 'تعذّر الوصول إلى الخادم أو أنه لا يعمل بشكل سليم.',
    api: 'الواجهة البرمجية: {status}',
    database: 'قاعدة البيانات: {status}',
    redis: 'Redis: {status}',
    status: {
      ok: 'يعمل',
      down: 'متوقف',
    },
  },
}

export default ar
