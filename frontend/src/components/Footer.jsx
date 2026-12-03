import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Brand from './Brand.jsx';
import { isPublicDemo } from '@/services/publicDemo.js';

const sections = [
  ['quickLinks', [['/praxen', 'header:praxen'], ['/about', 'header:about'], ['/signup', 'footer:registerPractice']]],
  ['support', [['/faq', 'footer:faq'], ['/contact', 'footer:contact'], ['/accessibility', 'footer:accessibility']]],
  ['information', [['/privacy', 'footer:privacy'], ['/terms', 'footer:terms'], ['/impressum', 'footer:impressum'], ['/sitemap', 'footer:sitemap']]],
];

export default function Footer() {
  const { t } = useTranslation(['footer', 'header', 'hero', 'common']);

  return (
    <footer className='df-footer'>
      <div className='df-container'>
        <div className='df-footer-grid'>
          <div>
            <Brand />
            <p className='df-footer-tagline'>{t('hero:tagline')}</p>
            <p className='df-muted'>{t('common:demoDisclaimer')}</p>
          </div>
          {sections.map(([title, links]) => (
            <section key={title}>
              <h2>{t(title)}</h2>
              <ul>
                {links.filter(([path]) => !isPublicDemo || path !== '/signup').map(([path, label]) => (
                  <li key={path}><Link to={path === '/signup' ? '/signup?role=dentist' : path}>{t(label)}</Link></li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <p className='df-footer-bottom'>© {new Date().getFullYear()} DentaFinder</p>
      </div>
    </footer>
  );
}
