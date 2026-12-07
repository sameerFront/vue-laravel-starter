import type { MessageSchema } from '../en'

const verification: MessageSchema['verification'] = {
  resend: 'إعادة إرسال الرسالة',
  resendIn: 'إعادة الإرسال بعد {seconds} ث',
  resent: 'رابط تحقّق جديد في طريقه إليك.',
  alreadyVerified: 'بريدك الإلكتروني مُوثَّق بالفعل.',
  notice: {
    title: 'وثّق بريدك الإلكتروني',
    description: 'أرسلنا رابط التحقّق إلى {email}. افتحه لتفعيل حسابك.',
    hint: 'لم تجده؟ تحقّق من مجلد الرسائل غير المرغوب فيها، أو أرسل لنفسك رابطًا جديدًا.',
    logout: 'استخدام حساب آخر',
  },
  confirm: {
    title: 'جارٍ توثيق بريدك الإلكتروني',
    loading: 'جارٍ تأكيد عنوان بريدك الإلكتروني…',
    success: 'تم توثيق بريدك الإلكتروني. أهلًا بك!',
    invalidTitle: 'هذا الرابط غير صالح أو انتهت صلاحيته',
    invalidDescription:
      'تنتهي صلاحية روابط التحقّق بعد مدة، ولا تعمل إلا للحساب الذي طلبها. أرسل لنفسك رابطًا جديدًا.',
    retry: 'إعادة المحاولة',
    backHome: 'العودة إلى الرئيسية',
  },
}

export default verification
