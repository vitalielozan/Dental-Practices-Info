import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export default function Sitemap() {
  const { t } = useTranslation(['sitemap', 'header', 'footer', 'common']);

  return (
    <div className='container mx-auto max-w-4xl px-4 py-16'>
      <div className='prose dark:prose-invert'>
        <h1>{t('sitemap:title')}</h1>

        <ul className='list-disc ms-6'>
          <li>
            <Link to='/' className='link link-primary'>
              {t('header:home')}
            </Link>
          </li>
          <li>
            <Link to='/praxen' className='link link-primary'>
              {t('header:praxen')}
            </Link>
          </li>
          <li>
            <Link to='/about' className='link link-primary'>
              {t('header:about')}
            </Link>
          </li>
          <li>
            <Link to='/privacy' className='link link-primary'>
              {t('footer:privacy')}
            </Link>
          </li>
          <li>
            <Link to='/terms' className='link link-primary'>
              {t('footer:terms')}
            </Link>
          </li>
          <li>
            <Link to='/faq' className='link link-primary'>
              {t('footer:faq')}
            </Link>
          </li>
          <li>
            <Link to='/accessibility' className='link link-primary'>
              {t('footer:accessibility')}
            </Link>
          </li>
        </ul>

        <Link to='/' className='btn btn-primary mt-6'>
          {t('common:backHome')}
        </Link>
      </div>
    </div>
  );
}
