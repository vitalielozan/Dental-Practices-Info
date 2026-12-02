import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Building2, MapPin } from 'lucide-react';

export default function UserPraxenListing({ praxis }) {
  const { t } = useTranslation(['dashboard', 'userPraxis']);

  return (
    <article className='df-panel dash-panel dash-card'>
      <div className='dash-panel-header !mb-0'>
        <span className='df-icon-tile'><Building2 size={20} aria-hidden='true' /></span>
        <span className={`dash-status ${praxis.archivedAt ? 'dash-status--archived' : 'dash-status--confirmed'}`}>
          {t(praxis.archivedAt ? 'archived' : 'active')}
        </span>
      </div>
      <h3>{praxis.title}</h3>
      <p className='df-meta'><MapPin size={16} aria-hidden='true' />{praxis.location}</p>
      {praxis.praxis.description && <p className='df-muted df-card-description'>{praxis.praxis.description}</p>}
      <div className='dash-actions'>
        <Link className='btn' to={`/dentist-praxen/${praxis._id}`}>{t('viewPractice')}</Link>
      </div>
    </article>
  );
}
