import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Building2 } from 'lucide-react';
import UserPraxenListing from '@/components/users/UserPraxenListing.jsx';
import { DashboardEmpty, DashboardPage, DashboardPanel, ResourceState } from './DashboardParts.jsx';
import useOwnedPractices from './useOwnedPractices.js';

export default function DentistPractices() {
  const { t } = useTranslation(['dashboard', 'dentistHome', 'userSettings']);
  const practices = useOwnedPractices();
  const [filter, setFilter] = useState('all');
  const visible = practices.data?.filter((practice) => filter === 'all' || Boolean(practice.archivedAt) === (filter === 'archived'));

  return (
    <DashboardPage title={t('userSettings:myPractices')} description={t('practiceIntro')}
      actions={<Link className='btn btn-primary' to='/add-praxis'>{t('dentistHome:addPractice')}</Link>}>
      <DashboardPanel title={t('practiceList')}>
        <div role='group' aria-label={t('practiceFilter')} className='dash-controls'>
          {['all', 'active', 'archived'].map((value) => (
            <button type='button' key={value} aria-pressed={filter === value}
              className={`btn ${filter === value ? 'btn-primary' : 'btn-outline'}`} onClick={() => setFilter(value)}>
              {t(value === 'all' ? 'allPractices' : value)}
            </button>
          ))}
        </div>
        <ResourceState resource={practices} errorLabel={t('dentistHome:practicesUnavailable')}>
          {visible?.length ? (
            <div className='dash-card-grid'>
              {visible.map((practice) => <UserPraxenListing key={practice._id} praxis={practice} />)}
            </div>
          ) : <DashboardEmpty icon={Building2} title={t('noPracticesInView')} />}
        </ResourceState>
      </DashboardPanel>
    </DashboardPage>
  );
}
