import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { editPraxisThunk, getPraxenThunk } from '@/state/praxenSlice.js';
import { Plus } from 'lucide-react';
import { apiErrorMessage } from '@/services/apiErrorMessage.js';

function EditPraxis() {
  const navigate = useNavigate();
  const { t } = useTranslation(['praxisForm', 'praxis']);
  const dispatch = useDispatch();
  const { id } = useParams();
  const praxen = useSelector((state) => state.praxen.praxen);
  const currentPraxis = praxen.find((p) => p._id === id);

  const dayKeys = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
  const getInitialWorkingHours = () =>
    dayKeys.map((day) => ({
      day: t(`praxisForm:days.${day}`),
      open: '',
      close: '',
    }));

  const defaultFormData = {
    title: '',
    type: '',
    location: '',
    services: [''],
    workingHours: getInitialWorkingHours(),
    praxis: {
      description: '',
      address: [],
      contactEmail: '',
      contactPhone: '',
    },
  };

  const [formData, setFormData] = useState(currentPraxis || defaultFormData);

  useEffect(() => {
    if (!currentPraxis) {
      (async () => {
        try {
          const resultAction = await dispatch(getPraxenThunk());
          const allPraxen = resultAction.payload;
          const foundPraxis = allPraxen.find((p) => p._id === id);
          if (foundPraxis) {
            setFormData({
              ...foundPraxis,
              services: foundPraxis.services?.length
                ? foundPraxis.services
                : [''],
              workingHours: foundPraxis.workingHours?.length
                ? foundPraxis.workingHours
                : defaultFormData.workingHours,
              praxis: foundPraxis.praxis || defaultFormData.praxis,
            });
          }
        } catch (error) {
          console.error('Error fetching praxis', error);
        }
      })();
    }
  }, [
    id,
    currentPraxis,
    dispatch,
    defaultFormData.workingHours,
    defaultFormData.praxis,
  ]);

  const handleInputChange = (event) => {
    const { name, value } = event.target;
    if (name.startsWith('praxis.')) {
      const field = name.split('.')[1];
      setFormData((prevData) => ({
        ...prevData,
        praxis: {
          ...prevData.praxis,
          [field]: value,
        },
      }));
    } else {
      setFormData((prevData) => ({
        ...prevData,
        [name]: value,
      }));
    }
  };

  const handleServiceChange = (index, value) => {
    const updatedServices = [...formData.services];
    updatedServices[index] = value;
    setFormData((prevData) => ({
      ...prevData,
      services: updatedServices,
    }));
  };

  const addServiceField = () => {
    setFormData((prevData) => ({
      ...prevData,
      services: [...prevData.services, ''],
    }));
  };
  const removeServiceField = (index) => {
    setFormData((prevData) => ({
      ...prevData,
      services: prevData.services.filter((_, i) => i !== index),
    }));
  };

  const handleWorkingHoursChange = (index, field, value) => {
    const updatedHours = [...formData.workingHours];
    updatedHours[index] = {
      ...updatedHours[index],
      [field]: value,
    };
    setFormData((prevData) => ({
      ...prevData,
      workingHours: updatedHours,
    }));
  };

  const handleAddressChange = (index, field, value) => {
    const updatedAddresses = [...formData.praxis.address];
    updatedAddresses[index] = {
      ...updatedAddresses[index],
      [field]: value,
    };
    setFormData((prevData) => ({
      ...prevData,
      praxis: {
        ...prevData.praxis,
        address: updatedAddresses,
      },
    }));
  };

  const addAddressField = () => {
    setFormData((prevData) => ({
      ...prevData,
      praxis: {
        ...prevData.praxis,
        address: [
          ...prevData.praxis.address,
          { street: '', hausNr: '', zip: '', city: '' },
        ],
      },
    }));
  };

  const submitForm = async (e) => {
    e.preventDefault();
    try {
      const { title, type, location, services, workingHours, praxis } = formData;
      await dispatch(editPraxisThunk({
        _id: id,
        title,
        type,
        location,
        services,
        workingHours: workingHours.map(({ day, open, close }) => ({ day, open, close })),
        praxis: {
          description: praxis.description,
          address: praxis.address.map(({ street, hausNr, zip, city }) => ({ street, hausNr, zip, city })),
          contactEmail: praxis.contactEmail,
          contactPhone: praxis.contactPhone,
        },
      })).unwrap();
      toast.success(t('praxisForm:successUpdate'));
      navigate('/praxen');
    } catch (error) {
      console.log('Error updating praxis', error);
      toast.error(apiErrorMessage(error, t, t('praxisForm:errorUpdate')));
    }
  };

  return (
    <section className=''>
      <div className='container m-auto max-w-4xl py-24'>
        <div className='text-base-content px-6 py-8 mb-4 shadow-md rounded-md border m-4 md:m-0'>
          <form onSubmit={submitForm}>
            <h2 className='text-3xl text-center font-semibold mb-6'>
              {t('praxisForm:editTitle')}
            </h2>

            <div className='mb-4'>
              <label className='block  font-bold mb-2'>
                {t('praxisForm:praxisName')}
              </label>
              <input
                type='text'
                name='title'
                className='border rounded w-full py-2 px-3'
                placeholder={t('praxisForm:namePlaceholder')}
                required
                value={formData.title}
                onChange={handleInputChange}
              />
            </div>

            <div className='mb-4'>
              <label className='block  font-bold mb-2'>
                {t('praxisForm:type')}
              </label>
              <input
                type='text'
                name='type'
                className='border rounded w-full py-2 px-3'
                placeholder={t('praxisForm:typePlaceholder')}
                required
                value={formData.type}
                onChange={handleInputChange}
              />
            </div>

            <div className='mb-4'>
              <label className='block  font-bold mb-2'>
                {t('praxisForm:location')}
              </label>
              <input
                type='text'
                name='location'
                className='border rounded w-full py-2 px-3'
                placeholder={t('praxisForm:locationPlaceholder')}
                required
                value={formData.location}
                onChange={handleInputChange}
              />
            </div>

            <div className='mb-4'>
              <label className='block  font-bold mb-2'>
                {t('praxisForm:services')}
              </label>
              {formData.services.map((service, index) => (
                <div key={index} className='flex items-center mb-2'>
                  <input
                    key={index}
                    type='text'
                    className='border rounded w-full py-2 px-3 mb-2'
                    placeholder={t('praxisForm:serviceDescription')}
                    value={service}
                    onChange={(e) => handleServiceChange(index, e.target.value)}
                  />
                  <button
                    className='ml-2 mb-2 px-2 py-2 btn btn-outline btn-error'
                    onClick={() => removeServiceField(index)}
                  >
                    ✕
                  </button>
                </div>
              ))}
              <button
                type='button'
                className='btn btn-soft px-3 py-1 rounded flex items-center'
                onClick={addServiceField}
              >
                <Plus className='mr-2' /> {t('praxisForm:addService')}
              </button>
            </div>

            <div className='mb-4'>
              <label className='block  font-bold mb-2'>
                {t('praxis:hours')}
              </label>
              {formData.workingHours.map((day, index) => (
                <div
                  key={index}
                  className='flex justify-around items-center gap-4 mb-2'
                >
                  <span className='w-20 font-semibold'>{day.day}</span>
                  <input
                    type='time'
                    value={day.open}
                    onChange={(e) =>
                      handleWorkingHoursChange(index, 'open', e.target.value)
                    }
                    className='border rounded px-2 py-1'
                  />
                  <input
                    type='time'
                    value={day.close}
                    onChange={(e) =>
                      handleWorkingHoursChange(index, 'close', e.target.value)
                    }
                    className='border rounded px-2 py-1'
                  />
                </div>
              ))}
            </div>

            <h3 className='text-2xl mb-5'>{t('praxisForm:practiceInfo')}</h3>

            <div className='mb-4'>
              <label className='block  font-bold mb-2'>
                {t('praxisForm:description')}
              </label>
              <textarea
                name='praxis.description'
                className='border rounded w-full py-2 px-3'
                rows='4'
                placeholder={t('praxisForm:descriptionPlaceholder')}
                value={formData.praxis.description}
                onChange={handleInputChange}
              ></textarea>
            </div>

            <div className='mb-4'>
              <label className='block font-bold mb-2'>
                {t('praxisForm:addresses')}
              </label>
              {formData.praxis.address.map((addr, index) => (
                <div
                  key={index}
                  className='grid grid-cols-1 max-w-md gap-2 mb-2'
                >
                  <input
                    type='text'
                    placeholder={t('praxisForm:street')}
                    value={addr.street}
                    onChange={(e) =>
                      handleAddressChange(index, 'street', e.target.value)
                    }
                    className='border rounded px-2 py-1'
                  />
                  <input
                    type='text'
                    placeholder={t('praxisForm:houseNumber')}
                    value={addr.hausNr}
                    onChange={(e) =>
                      handleAddressChange(index, 'hausNr', e.target.value)
                    }
                    className='border rounded px-2 py-1'
                  />
                  <input
                    type='text'
                    placeholder={t('praxisForm:zip')}
                    value={addr.zip}
                    onChange={(e) =>
                      handleAddressChange(index, 'zip', e.target.value)
                    }
                    className='border rounded px-2 py-1'
                  />
                  <input
                    type='text'
                    placeholder={t('praxisForm:city')}
                    value={addr.city}
                    onChange={(e) =>
                      handleAddressChange(index, 'city', e.target.value)
                    }
                    className='border rounded px-2 py-1'
                  />
                </div>
              ))}
              <button
                type='button'
                className='btn btn-soft px-3 py-1 flex items-center'
                onClick={addAddressField}
              >
                <Plus className='mr-2' /> {t('praxisForm:addAddress')}
              </button>
            </div>

            <div className='mb-4'>
              <label className='block  font-bold mb-2'>
                {t('praxisForm:contactEmail')}
              </label>
              <input
                type='email'
                name='praxis.contactEmail'
                className='border rounded w-full py-2 px-3'
                placeholder={t('praxisForm:contactEmailPlaceholder')}
                required
                value={formData.praxis.contactEmail}
                onChange={handleInputChange}
              />
            </div>

            <div className='mb-4'>
              <label className='block font-bold mb-2'>
                {t('praxisForm:contactPhone')}
              </label>
              <input
                type='tel'
                name='praxis.contactPhone'
                className='border rounded w-full py-2 px-3'
                placeholder={t('praxisForm:contactPhonePlaceholder')}
                value={formData.praxis.contactPhone}
                onChange={handleInputChange}
              />
            </div>
            <div>
              <button
                className='btn btn-info font-bold py-2 px-4 rounded-full w-full'
                type='submit'
              >
                {t('praxisForm:updateButton')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}

export default EditPraxis;
