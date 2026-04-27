import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import MainLayout from '@/layouts/MainLayout.jsx';
import Home from '@/pages/Home.jsx';
import Praxen from '@/pages/Praxen.jsx';
import About from '@/pages/About.jsx';
import PrivacyPolicy from '@/pages/PrivacyPolicy.jsx';
import Terms from '@/pages/Terms.jsx';
import FAQ from '@/pages/FAQ.jsx';
import Sitemap from '@/pages/Sitemap.jsx';
import Accessibility from '@/pages/Accessibility.jsx';
import CookieConsentModal from '@/components/CookieConsentModal.jsx';

import ArztLayout from '@/layouts/ArztLayout.jsx';
import AddPraxis from '@/components/praxis/AddPraxis.jsx';
import PraxisDetails from '@/components/praxis/PraxisDetails.jsx';
import EditPraxis from '@/components/praxis/EditPraxis.jsx';

import PatientLayout from '@/layouts/PatientLayout.jsx';
import UserHome from '@/components/users/UserHome.jsx';
import UserPraxisListing from '@/components/users/UserPraxisListing.jsx';
import UserAppointments from '@/components/users/UserAppointments.jsx';
import UserFavorites from '@/components/users/UserFavorites.jsx';
import ForgotPassword from '@/pages/ForgotPassword.jsx';
import ResetPassword from '@/pages/ResetPassword.jsx';

import LogIn from '@/pages/LogIn.jsx';
import SignUp from '@/pages/SignUp.jsx';
import NotFound from '@/pages/NotFound.jsx';

const ProtectedDentistRoute = ({ currentUser, token, children }) => {
  if (!token || !currentUser) {
    return <Navigate to='/login' replace />;
  }
  if (currentUser.role !== 'dentist') {
    return <Navigate to='/' replace />;
  }
  return children;
};

const ProtectedPatientRoute = ({ currentUser, token, children }) => {
  if (!token || !currentUser) {
    return <Navigate to='/login' replace />;
  }
  if (currentUser.role !== 'patient') {
    return <Navigate to='/' replace />;
  }
  return children;
};

function AppRoutes() {
  const currentUser = useSelector((state) => state.users.currentUser);
  const token = useSelector((state) => state.users.token);

  return (
    <>
      <BrowserRouter>
        <CookieConsentModal />
        <Routes>
          <Route element={<MainLayout />}>
            <Route path='/' element={<Home />} />
            <Route path='/praxen' element={<Praxen />} />
            <Route path='/praxis/:id' element={<PraxisDetails />} />
            <Route path='/about' element={<About />} />

            <Route path='/privacy' element={<PrivacyPolicy />} />
            <Route path='/terms' element={<Terms />} />
            <Route path='/faq' element={<FAQ />} />
            <Route path='/sitemap' element={<Sitemap />} />
            <Route path='/accessibility' element={<Accessibility />} />
          </Route>

          {currentUser?.role === 'dentist' && (
            <Route element={<ArztLayout />}>
              <Route path='/dentist-dashboard' element={<UserHome />} />
              <Route
                path='/dentist-praxen/:id'
                element={<UserPraxisListing />}
              />
              <Route
                path='/add-praxis'
                element={
                  <ProtectedDentistRoute
                    currentUser={currentUser}
                    token={token}
                  >
                    <AddPraxis />
                  </ProtectedDentistRoute>
                }
              />
              <Route
                path='/edit-praxis/:id'
                element={
                  <ProtectedDentistRoute
                    currentUser={currentUser}
                    token={token}
                  >
                    <EditPraxis />
                  </ProtectedDentistRoute>
                }
              />
            </Route>
          )}

          {currentUser?.role === 'patient' && (
            <Route element={<PatientLayout />}>
              <Route path='/patient-home' element={<UserHome />} />
              <Route
                path='/patient-appointments'
                element={<UserAppointments />}
              />
              <Route path='/patient-favorites' element={<UserFavorites />} />
            </Route>
          )}

          <Route path='/login' element={<LogIn />} />
          <Route path='/signup' element={<SignUp />} />
          <Route path='/forgot-password' element={<ForgotPassword />} />
          <Route path='/reset-password' element={<ResetPassword />} />

          <Route path='*' element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </>
  );
}

export default AppRoutes;
