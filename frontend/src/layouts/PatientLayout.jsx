import React from 'react';
import { Outlet, Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';

function PatientLayout() {
  useSelector((state) => state.users.currentUser);

  return (
    <div className='flex min-h-screen flex-col font-main'>
      <Header />

      <main className='flex-1 p-6'>
        <Outlet />
      </main>

      <Footer />
    </div>
  );
}

export default PatientLayout;
