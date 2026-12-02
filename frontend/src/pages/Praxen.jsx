import { useTranslation } from 'react-i18next';
import PraxisListing from '@/components/praxis/PraxisListing.jsx';
import SearchBar from '@/components/SearchBar.jsx';
import SectionHeading from '@/components/SectionHeading.jsx';

export default function Praxen() {
  const { t } = useTranslation('searchBar');
  return (
    <div className='df-container'>
      <div className='df-search-head'>
        <SectionHeading as='h1' title={t('heading')} description={t('description')} />
      </div>
      <SearchBar filters />
      <div className='df-results'><PraxisListing /></div>
    </div>
  );
}
