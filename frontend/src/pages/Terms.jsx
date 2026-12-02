import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export default function Terms() {
  const { t } = useTranslation(['terms', 'common']);

  return (
    <article className='df-article'>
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
    </article>
  );
}
