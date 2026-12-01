import React from 'react';
import PraxisListings from '@/components/praxis/PraxisListing.jsx';
import SearchBar from '@/components/SearchBar.jsx';

function Praxen() {
  return (
    <section className='px-4 pb-6'>
      <SearchBar filters />
      <PraxisListings />
    </section>
  );
}

export default Praxen;
