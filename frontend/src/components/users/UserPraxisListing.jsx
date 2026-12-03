import { useCallback, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Archive, Building2 } from 'lucide-react';
import { toast } from 'react-toastify/unstyled';
import { deletePraxisThunk } from '@/state/praxenSlice.js';
import { getOwnedPractice } from '@/services/apiPraxen.js';
import { formatTime, hoursLocale, localDay } from '@/services/practiceHours.js';
import ConfirmAction from '@/components/dashboard/ConfirmAction.jsx';
import Feedback from '@/components/Feedback.jsx';
import { DashboardEmpty, DashboardPage, DashboardPanel, ResourceState } from '@/components/dashboard/DashboardParts.jsx';
import useDashboardResource from '@/components/dashboard/useDashboardResource.js';
import useOwnedPractices from '@/components/dashboard/useOwnedPractices.js';

export default function UserPraxisListing() {
  const { id } = useParams();
  return <OwnedPractice key={id} id={id} />;
}

function OwnedPractice({ id }) {
  const { t, i18n } = useTranslation(['dashboard', 'userPraxis', 'praxis']);
  const load = useCallback((signal) => getOwnedPractice(id, signal), [id]);
  const resource = useDashboardResource(load);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [confirming, setConfirming] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [error, setError] = useState(false);
  const back = { to: '/dentist-dashboard', label: t('praxis:backToOverview') };
  const practice = resource.data;
  const time = hoursLocale(i18n.resolvedLanguage);

  async function archive() {
    setConfirming(false);
    setArchiving(true);
    setError(false);
    try {
      await dispatch(deletePraxisThunk(id)).unwrap();
      toast.success(t('userPraxis:deletedSuccessfully'));
      navigate('/dentist-practices');
    } catch {
      setError(true);
    } finally {
      setArchiving(false);
    }
  }

  return (
    <DashboardPage title={practice?.title || t('userPraxis:myPractice')}
      description={practice?.location} back={back}
      actions={practice && !practice.archivedAt && <Link to={`/edit-praxis/${id}`} className='btn btn-primary'>{t('userPraxis:editPractice')}</Link>}>
      {resource.error?.response?.status === 404 ? <DashboardPanel title={t('userPraxis:noPracticesFound')}>
        <DashboardEmpty icon={Building2} title={t('ownedPracticeUnavailable')} />
      </DashboardPanel> : (
        <ResourceState resource={resource} errorLabel={t('userPraxis:loadFailed')}>
          {practice && (
            <>
              <PracticeSwitcher id={id} />
              {practice.archivedAt && <Feedback>{t('archivedPracticeNote')}</Feedback>}
              <div className='dash-detail-grid'>
                <DashboardPanel title={t('userPraxis:practiceInfo')}>
                  <dl className='dash-data'>
                    <div><dt>{t('praxis:type')}</dt><dd>{practice.type === 'Klinik' ? t('praxis:clinic') : practice.type}</dd></div>
                    <div><dt>{t('praxis:description')}</dt><dd>{practice.praxis.description || t('unavailable')}</dd></div>
                    {practice.services?.length > 0 && (
                      <div><dt>{t('praxis:services')}</dt><dd><ul className='list-disc ps-5'>
                        {practice.services.filter(Boolean).map((service, index) => <li key={index}>{service}</li>)}
                      </ul></dd></div>
                    )}
                  </dl>
                </DashboardPanel>
                <DashboardPanel title={t('contactAndAddress')}>
                  <dl className='dash-data'>
                    <div><dt>{t('userPraxis:address')}</dt><dd>
                      {practice.praxis.address.length ? practice.praxis.address.map(({ street, hausNr, zip, city }, index) => (
                        <address key={index}>{street} {hausNr}<br />{zip} {city}</address>
                      )) : t('unavailable')}
                    </dd></div>
                    <div><dt>{t('userPraxis:contactEmail')}</dt><dd>{practice.praxis.contactEmail || t('unavailable')}</dd></div>
                    <div><dt>{t('userPraxis:contactPhone')}</dt><dd>{practice.praxis.contactPhone || t('unavailable')}</dd></div>
                  </dl>
                </DashboardPanel>
                <DashboardPanel title={t('praxis:hours')}>
                  {practice.workingHours.length ? (
                    <dl className='dash-data'>
                      {practice.workingHours.map(({ day, open, close }, index) => (
                        <div key={index}>
                          <dt>{localDay(day || '', i18n.resolvedLanguage)}</dt>
                          <dd>{open && close ? `${formatTime(open, time)} – ${formatTime(close, time)}` : t('praxis:noHoursForDay')}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : <p className='df-muted'>{t('praxis:noHours')}</p>}
                </DashboardPanel>
                {!practice.archivedAt && (
                  <DashboardPanel title={t('userPraxis:managePractice')}>
                    <p className='df-muted mb-3'>{t('archivePolicy')}</p>
                    {error && <Feedback tone='error'>{t('userPraxis:deleteFailed')}</Feedback>}
                    <button className='btn btn-outline btn-error' type='button' disabled={archiving} onClick={() => setConfirming(true)}>
                      <Archive size={18} aria-hidden='true' />{t('userPraxis:deletePractice')}
                    </button>
                  </DashboardPanel>
                )}
              </div>
            </>
          )}
        </ResourceState>
      )}
      {confirming && <ConfirmAction title={t('userPraxis:deletePractice')} description={t('userPraxis:archiveConfirmation')}
        action={t('userPraxis:deletePractice')} danger confirm={archive} dismiss={() => setConfirming(false)} />}
    </DashboardPage>
  );
}

function PracticeSwitcher({ id }) {
  const { t } = useTranslation('dashboard');
  const practices = useOwnedPractices();
  const navigate = useNavigate();
  if (!practices.data?.some((practice) => practice._id === id)) return null;
  return (
    <div className='dash-controls'>
      <label className='df-field'>
        <span>{t('switchPractice')}</span>
        <select value={id} onChange={(event) => navigate(`/dentist-praxen/${event.target.value}`)}>
          {practices.data.map((practice) => (
            <option key={practice._id} value={practice._id}>
              {practice.archivedAt ? t('archivedChoice', { title: practice.title }) : practice.title}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
