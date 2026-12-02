import { useTranslation } from 'react-i18next';
import Header from '@/components/Header.jsx';

export default function AuthLayout({ children }) {
  const { t } = useTranslation(['header', 'hero']);

  return (
    <div className='df-shell df-auth'>
      <a className='df-skip' href='#main-content'>{t('header:skip')}</a>
      <Header compact />
      <main id='main-content' tabIndex={-1} className='df-container df-auth-grid'>
        <div className='df-auth-form'>{children}</div>
        <div className='df-auth-art' aria-hidden='true'>
          <figure className='df-editorial df-editorial--auth'>
            <figcaption className='df-photo-caption'>{t('hero:illustrative')}</figcaption>
          </figure>
          <p>{t('hero:tagline')}</p>
        </div>
      </main>
    </div>
  );
}
