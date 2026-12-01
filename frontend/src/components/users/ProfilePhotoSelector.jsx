import React, { useEffect, useRef, useState } from 'react';
import { User, Upload, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { IMAGE_ACCEPT, imageSelectionError } from '@/services/uploadImage.js';

function ProfilePhotoSelector({ image, setImage }) {
  const inputRef = useRef(null);
  const { t } = useTranslation('userAccount');
  const [previewUrl, setPreviewUrl] = useState(null);
  const [selectionError, setSelectionError] = useState(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (file) {
      const error = imageSelectionError(file);
      setSelectionError(error);
      setImage(error ? null : file);
      setPreviewUrl(error ? null : URL.createObjectURL(file));
    }
  };

  const handleRemoveImage = () => {
    setImage(null);
    setPreviewUrl(null);
    setSelectionError(null);
  };

  const onChooseFile = () => {
    inputRef.current.click();
  };

  return (
    <div className='flex flex-col items-center mb-6'>
      <input
        type='file'
        accept={IMAGE_ACCEPT}
        aria-label={t('mediaChoose')}
        ref={inputRef}
        onChange={handleImageChange}
        className='hidden'
      />

      {!image ? (
        <div className='w-20 h-20 flex items-center justify-center bg-indigo-100 dark:bg-indigo-600 rounded-full relative'>
          <User className='text-4xl text-indigo-500' />
          <button
            type='button'
            className='w-8 h-8 flex items-center justify-center bg-indigo-200 dark:bg-indigo-900 text-gray-700 dark:text-gray-400 cursor-pointer rounded-full absolute -bottom-1 -right-1'
            onClick={onChooseFile}
            aria-label={t('mediaChoose')}
          >
            <Upload />
          </button>
        </div>
      ) : (
        <div className='relative'>
          <img
            src={previewUrl}
            alt={t('mediaPreview')}
            className='w-20 h-20 rounded-full object-cover'
          />
          <button
            type='button'
            className='w-8 h-8 flex items-center justify-center cursor-pointer dark:bg-red-800 bg-red-500 dark:text-white text-gray-700 rounded-full absolute -bottom-1 -right-1'
            onClick={handleRemoveImage}
            aria-label={t('mediaRemoveSelection')}
          >
            <Trash2 />
          </button>
        </div>
      )}
      {selectionError && <p role='alert' className='mt-2 text-sm'>{t(selectionError)}</p>}
    </div>
  );
}

export default ProfilePhotoSelector;
