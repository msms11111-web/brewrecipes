import { redirect } from 'next/navigation';

/** التجربة صارت هي الصفحة الرئيسية؛ الرابط القديم يبقى صالحًا */
export default function SignaturePage() {
  redirect('/');
}
