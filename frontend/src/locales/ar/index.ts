import type { MessageSchema } from '../en'
import activity from './activity'
import auth from './auth'
import dashboard from './dashboard'
import dataTable from './dataTable'
import password from './password'
import profile from './profile'
import users from './users'
import verification from './verification'

const ar: MessageSchema = {
  auth,
  password,
  verification,
  dashboard,
  users,
  activity,
  profile,
  dataTable,
  form: {
    unexpectedError: 'حدث خطأ ما. يرجى المحاولة مرة أخرى.',
    networkError: 'تعذّر الاتصال بالخادم. تحقق من اتصالك وحاول مرة أخرى.',
    showPassword: 'إظهار كلمة المرور',
    hidePassword: 'إخفاء كلمة المرور',
    // «أحرف» suits 3–10; switch to «حرفًا» if the minimum ever goes above 10.
    passwordHint: '{min} أحرف على الأقل.',
  },
  app: {
    name: 'قالب Vue + Laravel',
    tagline: 'الأساس جاهز، والميزات تُضاف مرحلةً بعد مرحلة.',
  },
  theme: {
    label: 'المظهر: {mode}',
    toggle: 'تغيير المظهر (الحالي: {mode})',
    mode: {
      light: 'فاتح',
      dark: 'داكن',
      system: 'حسب النظام',
    },
  },
  locale: {
    label: 'تغيير اللغة إلى',
    switchTo: 'English',
  },
  roles: {
    admin: 'مدير النظام',
    manager: 'مشرف',
    user: 'مستخدم',
  },
  common: {
    cancel: 'إلغاء',
    retry: 'إعادة المحاولة',
    loading: 'جارٍ التحميل…',
    loadError: 'تعذّر تحميل هذه البيانات.',
  },
  nav: {
    label: 'التنقل الرئيسي',
    dashboard: 'لوحة التحكم',
    users: 'المستخدمون',
    activity: 'النشاط',
    profile: 'الملف الشخصي',
  },
  layout: {
    toggleSidebar: 'إظهار الشريط الجانبي أو إخفاؤه',
    collapseSidebar: 'طيّ الشريط الجانبي',
    expandSidebar: 'توسيع الشريط الجانبي',
    openMenu: 'فتح القائمة',
    closeMenu: 'إغلاق القائمة',
    menuTitle: 'التنقل',
    skipToContent: 'الانتقال إلى المحتوى الرئيسي',
  },
  userMenu: {
    label: 'قائمة الحساب',
    profile: 'الملف الشخصي',
    logout: 'تسجيل الخروج',
    guest: 'زائر',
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
  errors: {
    forbidden: {
      title: 'غير مسموح بالوصول',
      description: 'ليست لديك صلاحية لعرض هذه الصفحة.',
    },
    notFound: {
      title: 'الصفحة غير موجودة',
      description: 'الصفحة التي تبحث عنها غير موجودة أو تم نقلها.',
    },
    backHome: 'العودة إلى الرئيسية',
  },
}

export default ar
