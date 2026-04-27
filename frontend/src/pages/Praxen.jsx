import React from 'react';
import PraxisListings from '@/components/praxis/PraxisListing.jsx';
import { useSelector } from 'react-redux';
import SearchBar from '@/components/SearchBar.jsx';

function Praxen() {
  const query = useSelector((state) => state.search.query);

  return (
    <section className='px-4 pb-6'>
      <SearchBar />
      <PraxisListings query={query} />
    </section>
  );
}

export default Praxen;
