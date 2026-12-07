import type { MessageSchema } from '../en'

const activity: MessageSchema['activity'] = {
  title: 'سجل النشاط',
  subtitle: 'عمليات تسجيل الدخول والتغييرات على الحسابات في التطبيق، الأحدث أولًا.',
  listLabel: 'إدخالات النشاط',
  filter: {
    label: 'الحدث',
    all: 'كل الأحداث',
    clear: 'عرض كل الأحداث',
  },
  events: {
    created: 'إنشاء',
    updated: 'تعديل',
    deleted: 'حذف',
    restored: 'استعادة',
    login: 'تسجيل دخول',
    logout: 'تسجيل خروج',
    login_failed: 'دخول فاشل',
    other: 'أخرى',
  },
  sentence: {
    created: 'أنشأ {causer} {subject}',
    updated: 'عدّل {causer} {subject}',
    deleted: 'حذف {causer} {subject}',
    restored: 'استعاد {causer} {subject}',
    login: 'سجّل {causer} الدخول',
    logout: 'سجّل {causer} الخروج',
    login_failed: 'محاولة دخول فاشلة بالبريد {email}',
    login_failedNoEmail: 'محاولة دخول فاشلة',
    other: '{causer}: {description}',
  },
  causer: {
    system: 'النظام',
    unknown: 'مستخدم غير معروف',
  },
  subject: {
    User: 'المستخدم #{id}',
    other: '{type} #{id}',
  },
  ip: 'عنوان IP: {ip}',
  changes: {
    show: 'عرض التغييرات ({count})',
    hide: 'إخفاء التغييرات',
    before: 'قبل:',
    after: 'بعد:',
    empty: 'فارغ',
  },
  fields: {
    name: 'الاسم',
    email: 'البريد الإلكتروني',
    email_verified_at: 'توثيق البريد',
  },
  empty: {
    title: 'لا يوجد نشاط بعد',
    description: 'ستظهر هنا عمليات تسجيل الدخول والتغييرات على الحسابات.',
    filteredTitle: 'لا توجد نتائج مطابقة لعامل التصفية',
    filteredDescription: 'لم تُسجَّل أي أحداث من نوع «{event}».',
  },
  pagination: {
    label: 'صفحات النشاط',
    previous: 'السابق',
    next: 'التالي',
    previousPage: 'الصفحة السابقة',
    nextPage: 'الصفحة التالية',
    status: 'الصفحة {page} من {total}',
  },
}

export default activity
