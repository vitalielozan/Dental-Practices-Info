import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export default function Accessibility() {
  const { t } = useTranslation(['accessibility', 'common']);

  return (
    <article className='df-article'>
      <h1>{t('accessibility:title')}</h1>

      <p className='text-base-content/80'>{t('accessibility:intro')}</p>

      <h2>{t('accessibility:section1.title')}</h2>
      <p className='text-base-content/80'>
        {t('accessibility:section1.text')}
      </p>

      <h2>{t('accessibility:section2.title')}</h2>
      <p className='text-base-content/80'>
        {t('accessibility:section2.text')}
      </p>
      <p><Link className='df-link inline-flex min-h-11 items-center' to='/contact'>{t('accessibility:contactLink')}</Link></p>

      <Link to='/' className='btn btn-primary mt-6'>
        {t('common:backHome')}
      </Link>
    </article>
  );
}
