import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import FaqList from '@/components/FaqList.jsx';

export default function FAQ() {
  const { t } = useTranslation(['faq', 'footer']);
  return (
    <section className='df-article'>
      <h1>{t('title')}</h1>
      <FaqList />
      <Link to='/contact' className='btn mt-6'>{t('footer:contact')}</Link>
    </section>
  );
}
