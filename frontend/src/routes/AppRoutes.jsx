import { lazy, Suspense, useEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import MainLayout from '@/layouts/MainLayout.jsx';
import { useTranslation } from 'react-i18next';
import { pageMetadata } from '@/services/pageMetadata.js';
import { isPublicDemo } from '@/services/publicDemo.js';
import Loader from '@/components/Loader.jsx';

const Home = lazy(() => import('@/pages/Home.jsx'));
const Praxen = lazy(() => import('@/pages/Praxen.jsx'));
const About = lazy(() => import('@/pages/About.jsx'));
const Contact = lazy(() => import('@/pages/Contact.jsx'));
const PrivacyPolicy = lazy(() => import('@/pages/PrivacyPolicy.jsx'));
const Terms = lazy(() => import('@/pages/Terms.jsx'));
const Impressum = lazy(() => import('@/pages/Impressum.jsx'));
const FAQ = lazy(() => import('@/pages/FAQ.jsx'));
const Sitemap = lazy(() => import('@/pages/Sitemap.jsx'));
const Accessibility = lazy(() => import('@/pages/Accessibility.jsx'));
const PraxisDetails = lazy(() => import('@/components/praxis/PraxisDetails.jsx'));
const AddPraxis = lazy(() => import('@/components/praxis/AddPraxis.jsx'));
const EditPraxis = lazy(() => import('@/components/praxis/EditPraxis.jsx'));
const DashboardLayout = lazy(() => import('@/layouts/DashboardLayout.jsx'));
const PatientHome = lazy(() => import('@/components/users/PatientHome.jsx'));
const DentistHome = lazy(() => import('@/components/users/DentistHome.jsx'));
const DentistPractices = lazy(() => import('@/components/dashboard/DentistPractices.jsx'));
const DentistReviews = lazy(() => import('@/components/dashboard/DentistReviews.jsx'));
const AccountSettings = lazy(() => import('@/components/dashboard/AccountSettings.jsx'));
const UserPraxisListing = lazy(() => import('@/components/users/UserPraxisListing.jsx'));
const UserAppointments = lazy(() => import('@/components/users/UserAppointments.jsx'));
const UserFavorites = lazy(() => import('@/components/users/UserFavorites.jsx'));
const ForgotPassword = lazy(() => import('@/pages/ForgotPassword.jsx'));
const ResetPassword = lazy(() => import('@/pages/ResetPassword.jsx'));
const LogIn = lazy(() => import('@/pages/LogIn.jsx'));
const SignUp = lazy(() => import('@/pages/SignUp.jsx'));
const NotFound = lazy(() => import('@/pages/NotFound.jsx'));

function RequireRole({ role }) {
  const user = useSelector((state) => state.users.currentUser);
  if (!user) return <Navigate to='/login' replace />;
  if (user.role !== role) return <Navigate to='/' replace />;
  return <DashboardLayout key={user._id} role={role} />;
}

function RouteDocument() {
  const { pathname, hash } = useLocation();
  const { i18n } = useTranslation();
  const previous = useRef(pathname);

  useEffect(() => {
    const meta = pageMetadata(pathname, i18n.language);
    if (!meta.practiceId || previous.current !== pathname) document.title = meta.title;
    if (previous.current === pathname) return;
    previous.current = pathname;
    if (!hash) {
      window.scrollTo(0, 0);
      document.getElementById('main-content')?.focus({ preventScroll: true });
    }
  }, [pathname, hash, i18n.language]);

  return null;
}

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Suspense fallback={<Loader route />}>
        <RouteDocument />
        <Routes>
          <Route element={<MainLayout />}>
            <Route path='/' element={<Home />} />
            <Route path='/praxen' element={<Praxen />} />
            <Route path='/praxis/:id' element={<PraxisDetails />} />
            <Route path='/about' element={<About />} />
            <Route path='/contact' element={<Contact />} />
            <Route path='/privacy' element={<PrivacyPolicy />} />
            <Route path='/terms' element={<Terms />} />
            <Route path='/impressum' element={<Impressum />} />
            <Route path='/faq' element={<FAQ />} />
            <Route path='/sitemap' element={<Sitemap />} />
            <Route path='/accessibility' element={<Accessibility />} />
            <Route path='*' element={<NotFound />} />
          </Route>
          <Route element={<RequireRole role='dentist' />}>
            <Route path='/dentist-dashboard' element={<DentistHome />} />
            <Route path='/dentist-practices' element={<DentistPractices />} />
            <Route path='/dentist-appointments' element={<UserAppointments dentist />} />
            <Route path='/dentist-reviews' element={<DentistReviews />} />
            <Route path='/dentist-settings' element={<AccountSettings />} />
            <Route path='/dentist-praxen/:id' element={<UserPraxisListing />} />
            <Route path='/add-praxis' element={<AddPraxis />} />
            <Route path='/edit-praxis/:id' element={<EditPraxis />} />
          </Route>
          <Route element={<RequireRole role='patient' />}>
            <Route path='/patient-home' element={<PatientHome />} />
            <Route path='/patient-appointments' element={<UserAppointments />} />
            <Route path='/patient-favorites' element={<UserFavorites />} />
            <Route path='/patient-settings' element={<AccountSettings />} />
          </Route>
          <Route path='/login' element={isPublicDemo ? <Navigate to='/about' replace /> : <LogIn />} />
          <Route path='/signup' element={isPublicDemo ? <Navigate to='/about' replace /> : <SignUp />} />
          <Route path='/forgot-password' element={isPublicDemo ? <Navigate to='/about' replace /> : <ForgotPassword />} />
          <Route path='/reset-password' element={isPublicDemo ? <Navigate to='/about' replace /> : <ResetPassword />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
