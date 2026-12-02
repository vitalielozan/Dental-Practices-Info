import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Feedback from '@/components/Feedback.jsx';
import { DashboardPage, DashboardPanel } from '@/components/dashboard/DashboardParts.jsx';
import { defaultWeekdays, localDay } from '@/services/practiceHours.js';
import { apiErrorMessage } from '@/services/apiErrorMessage.js';

const addressFields = [['street', 'street'], ['hausNr', 'houseNumber'], ['zip', 'zip'], ['city', 'city']];
const blankAddress = { street: '', hausNr: '', zip: '', city: '' };

function initialData(practice) {
  return {
    title: practice?.title ?? '',
    type: practice?.type ?? '',
    location: practice?.location ?? '',
    services: practice?.services?.length ? practice.services : [''],
    workingHours: practice?.workingHours?.length ? practice.workingHours :
      defaultWeekdays.map((day) => ({ day, open: '', close: '' })),
    description: practice?.praxis.description ?? '',
    address: practice?.praxis.address.length ? practice.praxis.address : [{ ...blankAddress }],
    contactEmail: practice?.praxis.contactEmail ?? '',
    contactPhone: practice?.praxis.contactPhone ?? '',
  };
}

export default function PracticeForm({ practice, onSave }) {
  const { t, i18n } = useTranslation(['praxisForm', 'dashboard', 'praxis', 'common']);
  const [fields, setFields] = useState(() => initialData(practice));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const back = practice ? `/dentist-praxen/${practice._id}` : '/dentist-practices';

  function change(field, value) {
    setFields((previous) => ({ ...previous, [field]: value }));
  }

  function updateEntry(field, index, value) {
    change(field, fields[field].map((entry, position) => position === index ? value : entry));
  }

  function removeEntry(field, index) {
    change(field, fields[field].filter((_, position) => index !== position));
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const { title, type, location, services, workingHours, description, address, contactEmail, contactPhone } = fields;
      await onSave({
        title, type, location,
        services: services.filter((service) => service.trim()),
        workingHours: workingHours.map(({ day, open, close }) => ({ day, open, close })),
        praxis: { description, address: address.map(({ street, hausNr, zip, city }) => ({ street, hausNr, zip, city })), contactEmail, contactPhone },
      });
    } catch (failure) {
      setError(apiErrorMessage(failure, t, t(practice ? 'errorUpdate' : 'errorAdd')));
    } finally {
      setBusy(false);
    }
  }

  return (
    <DashboardPage title={t(practice ? 'editTitle' : 'addTitle')} description={t('dashboard:practiceFormIntro')}
      back={{ to: back, label: t(practice ? 'dashboard:backToPractice' : 'dashboard:backToPractices') }}>
      <form className='dash-page' onSubmit={submit}>
        <DashboardPanel title={t('practiceInfo')}>
          <div className='dash-form-fields'>
            {[['title', 'praxisName'], ['type', 'type'], ['location', 'location']].map(([key, label]) => (
              <label className='df-field' key={key}>
                <span>{t(label)}</span>
                <input required name={key} value={fields[key]} onChange={(event) => change(key, event.target.value)} />
              </label>
            ))}
            <label className='df-field dash-span'>
              <span>{t('description')}</span>
              <textarea name='description' className='df-control' rows='4' value={fields.description}
                onChange={(event) => change('description', event.target.value)} />
            </label>
          </div>
        </DashboardPanel>
        <DashboardPanel title={t('services')}>
          <div className='space-y-3'>
            {fields.services.map((value, index) => (
              <div className='dash-controls' key={index}>
                <label className='df-field'>
                  <span>{t('dashboard:serviceNumber', { number: index + 1 })}</span>
                  <input value={value} onChange={(event) => updateEntry('services', index, event.target.value)} />
                </label>
                <button className='btn' type='button' onClick={() => removeEntry('services', index)}>
                  {t('dashboard:removeService', { number: index + 1 })}
                </button>
              </div>
            ))}
            <button className='btn' type='button' onClick={() => change('services', [...fields.services, ''])}>{t('addService')}</button>
          </div>
        </DashboardPanel>
        <DashboardPanel title={t('praxis:hours')}>
          <div className='space-y-3'>
            {fields.workingHours.map((hours, index) => {
              const name = localDay(hours.day, i18n.resolvedLanguage);
              return (
                <div className='dash-inline-fields dash-hour-entry' key={index}>
                  <span className='font-semibold'>{name}</span>
                  {['open', 'close'].map((key) => (
                    <label className='df-field' key={key}>
                      <span>{t(`dashboard:${key}`)}</span>
                      <input type='time' aria-label={t(`dashboard:${key}Day`, { day: name })}
                        value={hours[key] || ''} onChange={(event) => updateEntry('workingHours', index, { ...hours, [key]: event.target.value })} />
                    </label>
                  ))}
                </div>
              );
            })}
          </div>
        </DashboardPanel>
        <DashboardPanel title={t('addresses')}>
          <div className='space-y-4'>
            {fields.address.map((address, index) => (
              <fieldset key={index}>
                <legend>{t('dashboard:addressNumber', { number: index + 1 })}</legend>
                <div className='dash-form-fields'>
                  {addressFields.map(([key, label]) => (
                    <label className='df-field' key={key}>
                      <span>{t(label)}</span>
                      <input required value={address[key] || ''} onChange={(event) => updateEntry('address', index, { ...address, [key]: event.target.value })} />
                    </label>
                  ))}
                </div>
                {fields.address.length > 1 && <button className='btn mt-2' type='button' onClick={() => removeEntry('address', index)}>
                  {t('dashboard:removeAddress', { number: index + 1 })}
                </button>}
              </fieldset>
            ))}
            <button className='btn' type='button' onClick={() => change('address', [...fields.address, { ...blankAddress }])}>{t('addAddress')}</button>
          </div>
        </DashboardPanel>
        <DashboardPanel title={t('dashboard:contactDetails')}>
          <div className='dash-form-fields'>
            {[['contactEmail', 'email'], ['contactPhone', 'tel']].map(([key, type]) => (
              <label className='df-field' key={key}>
                <span>{t(key)}</span>
                <input name={key} type={type} required={!practice} value={fields[key]}
                  onChange={(event) => change(key, event.target.value)} />
              </label>
            ))}
          </div>
        </DashboardPanel>
        {error && <Feedback tone='error'>{error}</Feedback>}
        <div className='dash-actions'>
          <button type='submit' className='btn btn-primary' disabled={busy}>{t(busy ? 'common:loading' : practice ? 'updateButton' : 'addButton')}</button>
          <Link className='btn' to={back}>{t('common:cancel')}</Link>
        </div>
      </form>
    </DashboardPage>
  );
}
