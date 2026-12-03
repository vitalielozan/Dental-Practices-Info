import { useTranslation } from 'react-i18next';
import SearchBar from './SearchBar.jsx';
import { isPublicDemo } from '@/services/publicDemo.js';

export default function Hero() {
  const { t } = useTranslation('hero');

  return (
    <section className='df-hero' aria-labelledby='home-title'>
      <div className='df-container df-hero-grid'>
        <div className='df-hero-content'>
          <h1 id='home-title'>{t('title')} <span className='block'>{t('titleAccent')}</span></h1>
          <p>{t(isPublicDemo ? 'publicSubtitle' : 'subtitle')}</p>
          <SearchBar />
        </div>
        <figure className='df-hero-image'>
          <img src='/editorial/clinic-hero.webp'
            srcSet='/editorial/clinic-hero-720.webp 720w, /editorial/clinic-hero.webp 1440w'
            sizes='(max-width: 47.99rem) 92vw, (max-width: 87rem) 48vw, 610px'
            width='1440' height='1080' fetchPriority='high' alt='' />
          <figcaption className='df-photo-caption'>{t('illustrative')}</figcaption>
        </figure>
      </div>
    </section>
  );
}
