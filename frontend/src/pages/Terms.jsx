import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export default function Terms() {
  const { t } = useTranslation(['terms', 'common']);

  return (
    <div className='container mx-auto max-w-4xl px-4 py-16'>
      <div className='prose dark:prose-invert'>
        <h1>{t('terms:title')}</h1>
        <p className='text-base-content/80'>{t('terms:intro')}</p>

        <h2>{t('terms:section1.title')}</h2>
        <p className='text-base-content/80'>{t('terms:section1.text')}</p>

        <h2>{t('terms:section2.title')}</h2>
        <p className='text-base-content/80'>{t('terms:section2.text')}</p>

        <h2>{t('terms:section3.title')}</h2>
        <p className='text-base-content/80'>{t('terms:section3.text')}</p>

        <Link to='/' className='btn btn-primary mt-6'>
          {t('common:backHome')}
        </Link>
      </div>
    </div>
  );
}
