import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { getPraxenThunk } from '@/state/praxenSlice.js';
import PraxisCard from './PraxisCard.jsx';

const PraxisListing = ({ isHome = false, query = '' }) => {
  const { t } = useTranslation('praxisForm');
  const dispatch = useDispatch();
  const { praxen, loading } = useSelector((state) => state.praxen);

  useEffect(() => {
    const fetchPraxen = async () => {
      try {
        await dispatch(getPraxenThunk(isHome));
      } catch (error) {
        console.error('Error fetching praxen', error);
      }
    };
    fetchPraxen();
  }, [isHome, dispatch]);

  const filteredListings = praxen.filter((praxis) =>
    praxis.title.toLowerCase().includes(query.toLowerCase()),
  );

  if (loading) {
    return (
      <section className='px-4 py-10'>
        <div className='container-xl lg:container m-auto text-center'>
          <span className='loading loading-spinner loading-xl'></span>
        </div>
      </section>
    );
  }

  return (
    <section className='px-4 py-10'>
      <div className='container-xl lg:container m-auto'>
        <h2 className='text-3xl font-bold text-base-content mb-6 text-center'>
          {isHome ? t('currentOffers') : t('searchOffers')}
        </h2>
        <div className='grid gap-6 px-4 py-8 sm:grid-cols-[repeat(auto-fit,minmax(250px,1fr))]'>
          {filteredListings.map((praxis) => (
            <PraxisCard praxis={praxis} key={praxis._id} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default PraxisListing;
