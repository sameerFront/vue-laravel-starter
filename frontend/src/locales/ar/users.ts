import type { MessageSchema } from '../en'

const users: MessageSchema['users'] = {
  title: 'المستخدمون',
  count: 'لا يوجد مستخدمون بعد | مستخدم واحد | عدد المستخدمين: {count}',
  caption: 'قائمة المستخدمين',
  columns: {
    user: 'المستخدم',
    name: 'الاسم',
    email: 'البريد الإلكتروني',
    roles: 'الأدوار',
    verified: 'الحالة',
    joined: 'تاريخ الانضمام',
  },
  search: {
    label: 'البحث في المستخدمين',
    placeholder: 'ابحث بالاسم أو البريد الإلكتروني…',
    clear: 'مسح البحث',
  },
  filters: {
    role: 'تصفية حسب الدور',
    allRoles: 'كل الأدوار',
    verified: 'تصفية حسب حالة البريد',
    allStatuses: 'كل الحالات',
    reset: 'إعادة ضبط عوامل التصفية',
  },
  status: {
    verified: 'موثّق',
    unverified: 'غير موثّق',
  },
  noRoles: 'بلا دور',
  empty: {
    title: 'لا يوجد مستخدمون بعد',
    description: 'سيظهر المستخدمون هنا بعد تسجيلهم.',
  },
  filteredEmpty: {
    title: 'لا يوجد مستخدمون يطابقون عوامل التصفية',
    description: 'جرّب كلمة بحث أخرى أو أعد ضبط عوامل التصفية.',
  },
  dataTable: {
    pagination: 'التنقل بين الصفحات',
    previous: 'السابق',
    next: 'التالي',
    previousPage: 'الانتقال إلى الصفحة السابقة',
    nextPage: 'الانتقال إلى الصفحة التالية',
    pageOf: 'الصفحة {page} من {pages}',
    range: '{from}–{to} من {total}',
    rowsPerPage: 'عدد الصفوف في الصفحة',
  },
}

export default users
