import React from 'react';
import Hero from '@/components/Hero.jsx';
import HomeCards from '@/components/HomeCards.jsx';
import PraxisListing from '@/components/praxis/PraxisListing.jsx';

import SearchBar from '@/components/SearchBar.jsx';
import { useSelector } from 'react-redux';

function Home() {
  const query = useSelector((state) => state.search.query);

  return (
    <>
      {/* Search Bar */}
      <SearchBar />

      {/*  Hero  */}
      <Hero />

      {/*  Developers and Employers  */}
      <HomeCards />

      {/*  Browse Jobs  */}
      <PraxisListing isHome={true} query={query} />
    </>
  );
}

export default Home;
