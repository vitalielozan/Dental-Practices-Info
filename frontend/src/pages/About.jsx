import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import SectionHeading from '@/components/SectionHeading.jsx';
import HomeCards from '@/components/HomeCards.jsx';
import { isPublicDemo } from '@/services/publicDemo.js';

export default function About() {
  const { t } = useTranslation(['about', 'hero', 'common']);
  return (
    <>
      <section className='df-section'>
        <div className='df-container df-split'>
          <div>
            <SectionHeading as='h1' title={t('pageTitle')} description={t('heroText')} />
            <p className='df-muted mt-4'>{t('missionText')}</p>
            <p className='df-muted mt-4'>{t('common:demoDisclaimer')}</p>
            <div className='mt-5 flex flex-wrap gap-2'>
              <Link to='/praxen' className='btn btn-primary'>{t('discoverClinics')}</Link>
              {!isPublicDemo && <Link to='/signup?role=dentist' className='btn'>{t('registerNow')}</Link>}
            </div>
          </div>
          <figure className='df-editorial'>
            <img src='/editorial/dental-consultation.webp' width='960' height='720' alt='' decoding='async' />
            <figcaption className='df-photo-caption'>{t('hero:illustrative')}</figcaption>
          </figure>
        </div>
      </section>
      <HomeCards />
    </>
  );
}
