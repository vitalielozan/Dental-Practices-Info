import { useState } from 'react';
import { MapPin } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import FavoriteButton from './FavoriteButton.jsx';
import PracticeRating from './PracticeRating.jsx';

export default function PraxisCard({ praxis, favorites }) {
  const { t } = useTranslation(['praxisForm', 'praxis']);
  const [expanded, setExpanded] = useState(false);
  const detail = `/praxis/${praxis._id}`;
  const location = [praxis.praxis.address[0]?.zip, praxis.location || praxis.praxis.address[0]?.city].filter(Boolean).join(' ');
  const description = praxis.praxis.description || '';

  return (
    <article className='df-practice-card'>
      <figure><img src='/editorial/practice-placeholder.webp' width='840' height='350' alt='' loading='lazy' decoding='async' /></figure>
      <div className='df-practice-card-content'>
        {praxis.type && <span className='badge badge-soft badge-primary df-practice-type'>
          {praxis.type === 'Klinik' ? t('praxis:clinic') : praxis.type}
        </span>}
        <h3><Link to={detail}>{praxis.title}</Link></h3>
        {location && <p className='df-meta'><MapPin size={16} aria-hidden='true' />{location}</p>}
        <PracticeRating id={praxis._id} />
        {description && <p className={expanded ? 'df-muted' : 'df-muted df-card-description'}>{description}</p>}
        {description.length > 90 && (
          <button type='button' className='df-link min-h-11 justify-self-start cursor-pointer' onClick={() => setExpanded(!expanded)}
            aria-expanded={expanded}>{t(expanded ? 'showLess' : 'showMore')}</button>
        )}
        <div className='df-card-actions'>
          <Link to={detail} className='btn btn-primary'>{t('learnMore')}</Link>
          <FavoriteButton id={praxis._id} favorites={favorites} />
        </div>
      </div>
    </article>
  );
}
