import type { MessageSchema } from '../en'

const auth: MessageSchema['auth'] = {
  fields: {
    name: 'الاسم الكامل',
    email: 'البريد الإلكتروني',
    password: 'كلمة المرور',
    passwordConfirmation: 'تأكيد كلمة المرور',
  },
  login: {
    title: 'مرحبًا بعودتك',
    description: 'سجّل الدخول إلى حسابك للمتابعة.',
    forgotPassword: 'نسيت كلمة المرور؟',
    remember: 'تذكّرني',
    submit: 'تسجيل الدخول',
    submitting: 'جارٍ تسجيل الدخول…',
    noAccount: 'ليس لديك حساب؟',
    registerLink: 'أنشئ حسابًا',
    welcome: 'أهلًا بعودتك يا {name}!',
  },
  register: {
    title: 'إنشاء حساب',
    description: 'أدخل بياناتك للبدء.',
    passwordHint: '8 أحرف على الأقل.',
    submit: 'إنشاء الحساب',
    submitting: 'جارٍ إنشاء الحساب…',
    hasAccount: 'لديك حساب بالفعل؟',
    loginLink: 'تسجيل الدخول',
    success: 'تم إنشاء الحساب. تحقّق من بريدك الوارد لتأكيد بريدك الإلكتروني.',
  },
  demo: {
    title: 'حسابات تجريبية',
    description: 'املأ النموذج بأحد الحسابات المُعدّة مسبقًا.',
    fill: 'تعبئة حساب {role} التجريبي',
    roles: {
      admin: 'المدير العام',
      manager: 'المشرف',
      user: 'المستخدم',
    },
  },
}

export default auth
