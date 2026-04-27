import React, { useState } from 'react';
import { MapPin, ChevronDown, ChevronUp, ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import bgCard from '@/assets/images/backgroundCard.jpg';
import { useNavigate } from 'react-router-dom';
import { motion as Motion } from 'framer-motion';

const PraxisCard = ({ praxis }) => {
  const { t } = useTranslation('praxisForm');
  const [showFullDesc, setShowFullDesc] = useState(false);
  const navigate = useNavigate();
  let description = praxis.praxis.description;

  if (!showFullDesc) {
    description = description.substring(0, 90) + '...';
  }

  return (
    <Motion.div
      className='card bg-base-100 shadow-md hover:shadow-xl transition-shadow duration-300 overflow-hidden'
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.02, y: -4 }}
      whileTap={{ scale: 0.98 }}
      transition={{ duration: 0.25 }}
    >
      <figure className='relative h-96 overflow-hidden bg-linear-to-br from-primary/20 to-primary/10'>
        <img
          src={bgCard}
          alt='dental image'
          className='w-full h-full object-cover'
        />
        <div className='absolute inset-0 bg-linear-to-t from-black/40 to-transparent'></div>
      </figure>

      <div className='card-body'>
        <div className='flex items-start justify-between mb-3'>
          <div className='badge badge-primary badge-lg text-xs font-semibold'>
            {praxis.type}
          </div>
        </div>

        <h3 className='card-title'>{praxis.title}</h3>
        <p className='text-sm text-base-content/70 leading-relaxed mb-0 grow'>
          {description}
        </p>

        <button
          className='text-xs text-primary font-semibold hover:text-primary-focus transition-colors cursor-pointer flex items-center gap-1 mb-3'
          onClick={() => setShowFullDesc((prev) => !prev)}
        >
          {showFullDesc ? (
            <>
              <span>{t('showLess')}</span>
              <ChevronUp size={12} />
            </>
          ) : (
            <>
              <span>{t('showMore')}</span>
              <ChevronDown size={12} />
            </>
          )}
        </button>

        <div className='flex items-center gap-2 text-sm text-base-content/60 mb-4 pb-4 border-b border-base-300'>
          <MapPin size={14} className='text-primary shrink-0' />
          <span className='truncate'>{praxis.location}</span>
        </div>

        <div className='card-actions justify-end'>
          <button
            className='btn btn-primary btn-sm gap-2'
            onClick={() => navigate(`/praxis/${praxis._id}`)}
          >
            {t('learnMore')}
            <ArrowRight size={12} />
          </button>
        </div>
      </div>
    </Motion.div>
  );
};

export default PraxisCard;
