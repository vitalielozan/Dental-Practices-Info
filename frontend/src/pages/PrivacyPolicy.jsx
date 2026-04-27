import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export default function PrivacyPolicy() {
  const { t } = useTranslation(['privacy', 'common']);

  return (
    <div className='container mx-auto max-w-4xl px-4 py-16'>
      <div className='prose dark:prose-invert'>
        <h1>{t('privacy:title')}</h1>
        <p className='text-base-content/80'>{t('privacy:intro')}</p>

        <h2>{t('privacy:section1.title')}</h2>
        <p className='text-base-content/80'>{t('privacy:section1.text')}</p>

        <h2>{t('privacy:section2.title')}</h2>
        <p className='text-base-content/80'>{t('privacy:section2.text')}</p>

        <h2>{t('privacy:section3.title')}</h2>
        <p className='text-base-content/80'>{t('privacy:section3.text')}</p>

        <Link to='/' className='btn btn-primary mt-6'>
          {t('common:backHome')}
        </Link>
      </div>
    </div>
  );
}
