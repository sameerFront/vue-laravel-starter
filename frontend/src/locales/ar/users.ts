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
  actions: {
    column: 'الإجراءات',
    menu: 'إجراءات {name}',
    add: 'إضافة مستخدم',
    edit: 'تعديل',
    delete: 'حذف',
  },
  form: {
    createTitle: 'إضافة مستخدم',
    createDescription: 'أنشئ حسابًا لشخص آخر. لن يحتاج إلى توثيق بريده الإلكتروني.',
    editTitle: 'تعديل المستخدم',
    editDescription: 'حدّث بيانات {name} ودوره.',
    name: 'الاسم الكامل',
    email: 'البريد الإلكتروني',
    role: 'الدور',
    password: 'كلمة المرور',
    passwordConfirmation: 'تأكيد كلمة المرور',
    passwordHint: '8 أحرف على الأقل.',
    keepPassword: 'اتركها فارغة للإبقاء على كلمة المرور الحالية.',
    cancel: 'إلغاء',
    create: 'إنشاء المستخدم',
    creating: 'جارٍ الإنشاء…',
    save: 'حفظ التغييرات',
    saving: 'جارٍ الحفظ…',
    created: 'تمت إضافة {name}.',
    updated: 'تم حفظ تغييرات {name}.',
  },
  delete: {
    title: 'حذف المستخدم',
    description: 'هل تريد حذف {name}؟ لن يتمكن بعد ذلك من تسجيل الدخول.',
    cancel: 'إلغاء',
    confirm: 'حذف المستخدم',
    deleting: 'جارٍ الحذف…',
    deleted: 'تم حذف {name}.',
  },
}

export default users
