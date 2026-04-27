import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { addPraxisThunk } from '@/state/praxenSlice.js';
import { Plus } from 'lucide-react';

function AddPraxis() {
  const { t } = useTranslation(['praxisForm', 'praxis']);
  const currentUser = useSelector((state) => state.users.currentUser);
  const navigate = useNavigate();
  const dispatch = useDispatch();


  const dayKeys = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
  const getInitialWorkingHours = () =>
    dayKeys.map((day) => ({
      day: t(`praxisForm:days.${day}`),
      open: '',
      close: '',
    }));

  const [formData, setFormData] = useState({
    title: '',
    type: '',
    location: '',
    services: [''],
    workingHours: getInitialWorkingHours(),
    praxis: {
      description: '',
      address: [
        {
          street: '',
          hausNr: '',
          zip: '',
          city: '',
        },
      ],
      contactEmail: '',
      contactPhone: '',
    },
  });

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
      const payload = {
        ...formData,
        praxis: {
          ...formData.praxis,
          user: currentUser._id,
        },
      };

      await dispatch(addPraxisThunk(payload));
      toast.success(t('successAdd'));

      setFormData({
        title: '',
        type: '',
        location: '',
        services: [''],
        workingHours: getInitialWorkingHours(),
        praxis: {
          description: '',
          address: [
            {
              street: '',
              hausNr: '',
              zip: '',
              city: '',
            },
          ],
          contactEmail: '',
          contactPhone: '',
        },
      });

      navigate('/praxen');
    } catch (error) {
      console.log('Error adding praxis', error);
      toast.error(t('praxisForm:errorAdd'));
    }
  };

  return (
    <section>
      <div className='container m-auto max-w-4xl py-24'>
        <div className='text-base-content px-6 py-8 mb-4 shadow-md rounded-md border m-4 md:m-0'>
          <form onSubmit={submitForm}>
            <h2 className='text-3xl text-center font-semibold mb-2'>
              {t('praxisForm:addTitle')}
            </h2>

            {/* PRACTICE NAME */}
            <div className='mb-4'>
              <label className='block font-bold mb-2'>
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

            {/* TYPE */}
            <div className='mb-4'>
              <label className='block font-bold mb-2'>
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

            {/* LOCATION */}
            <div className='mb-4'>
              <label className='block font-bold mb-2'>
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

            {/* SERVICES */}
            <div className='mb-4'>
              <label className='block font-bold mb-2'>
                {t('praxisForm:services')}
              </label>
              {formData.services.map((service, index) => (
                <input
                  key={index}
                  type='text'
                  className='border rounded w-full py-2 px-3 mb-2'
                  placeholder={t('praxisForm:serviceDescription')}
                  value={service}
                  onChange={(e) => handleServiceChange(index, e.target.value)}
                />
              ))}
              <button
                type='button'
                className='btn btn-soft px-3 py-1 flex items-center'
                onClick={addServiceField}
              >
                <Plus className='mr-2' /> {t('praxisForm:addService')}
              </button>
            </div>

            {/* WORKING HOURS */}
            <div className='mb-4'>
              <label className='block font-bold mb-2'>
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

            {/* DESCRIPTION */}
            <div className='mb-4'>
              <label className='block font-bold mb-2'>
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

            {/* ADDRESSES */}
            <div className='mb-4'>
              <label className='block font-bold mb-2'>
                {t('praxisForm:addresses')}
              </label>

              {formData.praxis.address.map((addr, index) => (
                <div
                  key={index}
                  className='grid grid-cols-1 max-w-sm gap-2 mb-2'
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

            {/* CONTACT EMAIL */}
            <div className='mb-4'>
              <label className='block font-bold mb-2'>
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

            {/* CONTACT PHONE */}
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
                {t('praxisForm:addButton')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}

export default AddPraxis;
