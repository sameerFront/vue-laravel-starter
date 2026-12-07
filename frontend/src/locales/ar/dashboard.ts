import type { MessageSchema } from '../en'

const dashboard: MessageSchema['dashboard'] = {
  welcome: 'مرحبًا بعودتك يا {name}',
  subtitle: 'إليك آخر ما يحدث في مساحة عملك.',
  updatedAt: 'آخر تحديث {time}',
  stats: {
    totalUsers: {
      title: 'إجمالي المستخدمين',
      hint: 'جميع الحسابات المسجّلة',
    },
    newThisWeek: {
      title: 'جدد هذا الأسبوع',
      vsLastWeek: 'مقارنةً بالأسبوع الماضي',
      noComparison: 'لا تسجيلات في الأسبوع الماضي للمقارنة',
    },
    staff: {
      title: 'فريق الإدارة',
      hint: 'مديرو النظام: {admins} · المشرفون: {managers}',
    },
    recentSignups: {
      title: 'التسجيلات ({days} يومًا)',
      hint: 'المتوسط اليومي: {average}',
    },
  },
  delta: {
    up: 'ارتفاع بنسبة {value} {context}',
    down: 'انخفاض بنسبة {value} {context}',
    flat: 'دون تغيير {context}',
  },
  charts: {
    signups: {
      title: 'التسجيلات',
      description: 'الحسابات الجديدة يوميًا خلال آخر {days} يومًا',
      series: 'التسجيلات',
      date: 'التاريخ',
      count: 'التسجيلات',
    },
    roles: {
      title: 'المستخدمون حسب الدور',
      description: 'توزيع الحسابات على الأدوار',
      total: 'الإجمالي',
      role: 'الدور',
      count: 'المستخدمون',
    },
  },
  comingSoon: {
    title: 'قريبًا',
    description: 'يجري بناء هذا القسم في المرحلة القادمة.',
  },
}

export default dashboard
