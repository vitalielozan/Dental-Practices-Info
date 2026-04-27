import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export default function FAQ() {
  const { t } = useTranslation(['faq', 'common']);

  return (
    <div className='container mx-auto max-w-4xl px-4 py-16'>
      <div className='prose dark:prose-invert'>
        <h1>{t('faq:title')}</h1>

        <h3>{t('faq:q1.title')}</h3>
        <p className='text-base-content/80'>{t('faq:q1.text')}</p>

        <h3>{t('faq:q2.title')}</h3>
        <p className='text-base-content/80'>{t('faq:q2.text')}</p>

        <h3>{t('faq:q3.title')}</h3>
        <p className='text-base-content/80'>{t('faq:q3.text')}</p>

        <Link to='/' className='btn btn-primary mt-6'>
          {t('common:backHome')}
        </Link>
      </div>
    </div>
  );
}
