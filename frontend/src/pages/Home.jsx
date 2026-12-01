import React from 'react';
import Hero from '@/components/Hero.jsx';
import HomeCards from '@/components/HomeCards.jsx';
import PraxisListing from '@/components/praxis/PraxisListing.jsx';

import SearchBar from '@/components/SearchBar.jsx';

function Home() {
  return (
    <>
      {/* Search Bar */}
      <SearchBar />

      {/*  Hero  */}
      <Hero />

      {/*  Developers and Employers  */}
      <HomeCards />

      {/*  Browse Jobs  */}
      <PraxisListing isHome />
    </>
  );
}

export default Home;
