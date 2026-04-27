import React from 'react';
import authlayout from '@/assets/images/auth-layout.jpg';

function AuthLayout({ children }) {
  return (
    <div className='flex flex-col min-h-screen font-main relative rounded-lg p-4'>
      <img
        src={authlayout}
        alt='Dentist clinic'
        className='absolute inset-0 h-full w-full object-cover object-center z-0'
      />

      {/* overlay container with responsive padding and a centered inner box */}
      <div className='flex-1 bg-black/20 backdrop-blur-sm px-4 sm:px-6 md:px-12 pt-8 pb-12 text-base-200 z-10 flex items-center justify-center'>
        {/* constrain width so forms don\'t stretch out on small devices */}
        <div className='w-full max-w-md'>
          {children}
        </div>
      </div>
    </div>
  );
}

export default AuthLayout;
