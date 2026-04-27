import React, { useRef, useState } from 'react';
import { User, Upload, Trash2 } from 'lucide-react';

function ProfilePhotoSelector({ image, setImage }) {
  const inputRef = useRef(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImage(file);
      const preview = URL.createObjectURL(file);
      setPreviewUrl(preview);
    }
  };

  const handleRemoveImage = () => {
    setImage(null);
    setPreviewUrl(null);
  };

  const onChooseFile = () => {
    inputRef.current.click();
  };

  return (
    <div className='flex justify-center mb-6'>
      <input
        type='file'
        accept='image/*'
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
          >
            <Upload />
          </button>
        </div>
      ) : (
        <div className='relative'>
          <img
            src={previewUrl}
            alt='profile foto'
            className='w-20 h-20 rounded-full object-cover'
          />
          <button
            type='button'
            className='w-8 h-8 flex items-center justify-center cursor-pointer dark:bg-red-800 bg-red-500 dark:text-white text-gray-700 rounded-full absolute -bottom-1 -right-1'
            onClick={handleRemoveImage}
          >
            <Trash2 />
          </button>
        </div>
      )}
    </div>
  );
}

export default ProfilePhotoSelector;
