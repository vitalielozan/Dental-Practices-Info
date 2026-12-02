import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, MapPin } from 'lucide-react';

const UserPraxenListing = ({ praxis }) => {
  const { t } = useTranslation(['userPraxen', 'userPraxis']);
  const navigate = useNavigate();
  const [showFullDesc, setShowFullDesc] = useState(false);
  let description = praxis?.praxis.description || '';
  if (!showFullDesc) {
    description = description.substring(0, 99) + '...';
  }

  return (
    <article className='card df-practice-card max-w-lg'>
      <div className='card-body flex flex-col justify-between '>
        <div className='mb-6'>
          <div className='text-sm my-2'>{praxis?.type}</div>
          <h3 className='card-title'>{praxis?.title}</h3>
          {praxis?.archivedAt && <p>{t('userPraxis:archived')}</p>}
        </div>
        <div className='mb-5 text-sm'>{description}</div>
        <button
          className='text-md text-left'
          type='button' aria-expanded={showFullDesc}
          onClick={() => setShowFullDesc((prev) => !prev)}
        >
          {showFullDesc ? t('less') : t('more')}
        </button>
        <div className='df-meta'>
          <MapPin size={18} aria-hidden='true' />
          <span>{praxis?.location}</span>
        </div>
        <div className='card-actions justify-end'>
          <button
            className='btn btn-primary'
            onClick={() => navigate(`/dentist-praxen/${praxis._id}`)}
          >
            {t('learnMore')}
            <ArrowRight size={12} />
          </button>
        </div>
      </div>
    </article>
  );
};

export default UserPraxenListing;
