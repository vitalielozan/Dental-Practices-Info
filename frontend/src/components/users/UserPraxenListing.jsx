import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion as Motion } from 'framer-motion';
import bgCard from '@/assets/images/backgroundCard.jpg';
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
    <Motion.div
      className='card bg-base-100 image-full max-w-lg shadow-lg'
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.03, y: -6 }}
      whileTap={{ scale: 0.98 }}
      transition={{ duration: 0.25 }}
    >
      <figure>
        <img src={bgCard} alt='dental image' />
      </figure>
      <div className='card-body flex flex-col justify-between '>
        <div className='mb-6'>
          <div className='text-sm my-2'>{praxis?.type}</div>
          <h3 className='card-title'>{praxis?.title}</h3>
          {praxis?.archivedAt && <p>{t('userPraxis:archived')}</p>}
        </div>
        <div className='mb-5 text-sm'>{description}</div>
        <button
          className='text-md text-left'
          onClick={() => setShowFullDesc((prev) => !prev)}
        >
          {showFullDesc ? t('less') : t('more')}
        </button>
        <div className='flex items-center text-sky-700 text-sm'>
          <MapPin className='mr-2' size={24} />
          <span>{praxis?.location}</span>
        </div>
        <div className='card-actions justify-end'>
          <button
            className='btn btn-info'
            onClick={() => navigate(`/dentist-praxen/${praxis._id}`)}
          >
            {t('learnMore')}
            <ArrowRight size={12} />
          </button>
        </div>
      </div>
    </Motion.div>
  );
};

export default UserPraxenListing;
