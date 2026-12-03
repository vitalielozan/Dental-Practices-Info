import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Hero from '@/components/Hero.jsx';
import HomeCards from '@/components/HomeCards.jsx';
import PraxisListing from '@/components/praxis/PraxisListing.jsx';
import FaqList from '@/components/FaqList.jsx';
import SectionHeading from '@/components/SectionHeading.jsx';
import { isPublicDemo } from '@/services/publicDemo.js';

export default function Home() {
  const { t } = useTranslation(['homeCards', 'faq', 'hero']);
  return (
    <>
      <Hero />
      <HomeCards />
      <div className='df-section'>
        <div className='df-container'>
          <PraxisListing isHome />
        </div>
      </div>
      <section className='df-section df-section--panel'>
        <div className='df-container df-split df-cta'>
          <div>
            <SectionHeading title={t('homeCards:dentistsTitle')} description={t('homeCards:dentistsText')} />
            {!isPublicDemo && <Link to='/signup?role=dentist' className='btn btn-primary mt-5'>{t('homeCards:dentistsAction')}</Link>}
          </div>
          <figure className='df-editorial'>
            <img src='/editorial/dental-reception.webp' width='960' height='720' alt='' loading='lazy' decoding='async' />
            <figcaption className='df-photo-caption'>{t('hero:illustrative')}</figcaption>
          </figure>
        </div>
      </section>
      <section className='df-section'>
        <div className='df-container df-split items-start'>
          <div>
            <SectionHeading title={t('faq:title')} />
            <Link to='/faq' className='btn mt-4'>{t('faq:allQuestions')}</Link>
          </div>
          <FaqList short />
        </div>
      </section>
    </>
  );
}
