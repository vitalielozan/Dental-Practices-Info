import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import MainLayout from '@/layouts/MainLayout.jsx';
import CookieConsentModal from '@/components/CookieConsentModal.jsx';
import Loader from '@/components/Loader.jsx';

const Home = lazy(() => import('@/pages/Home.jsx'));
const Praxen = lazy(() => import('@/pages/Praxen.jsx'));
const About = lazy(() => import('@/pages/About.jsx'));
const Contact = lazy(() => import('@/pages/Contact.jsx'));
const PrivacyPolicy = lazy(() => import('@/pages/PrivacyPolicy.jsx'));
const Terms = lazy(() => import('@/pages/Terms.jsx'));
const FAQ = lazy(() => import('@/pages/FAQ.jsx'));
const Sitemap = lazy(() => import('@/pages/Sitemap.jsx'));
const Accessibility = lazy(() => import('@/pages/Accessibility.jsx'));
const PraxisDetails = lazy(() => import('@/components/praxis/PraxisDetails.jsx'));
const AddPraxis = lazy(() => import('@/components/praxis/AddPraxis.jsx'));
const EditPraxis = lazy(() => import('@/components/praxis/EditPraxis.jsx'));
const UserHome = lazy(() => import('@/components/users/UserHome.jsx'));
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
  return <MainLayout dashboard />;
}

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <CookieConsentModal />
      <Suspense fallback={<Loader />}>
        <Routes>
          <Route element={<MainLayout />}>
            <Route path='/' element={<Home />} />
            <Route path='/praxen' element={<Praxen />} />
            <Route path='/praxis/:id' element={<PraxisDetails />} />
            <Route path='/about' element={<About />} />
            <Route path='/contact' element={<Contact />} />
            <Route path='/privacy' element={<PrivacyPolicy />} />
            <Route path='/terms' element={<Terms />} />
            <Route path='/faq' element={<FAQ />} />
            <Route path='/sitemap' element={<Sitemap />} />
            <Route path='/accessibility' element={<Accessibility />} />
            <Route path='*' element={<NotFound />} />
          </Route>
          <Route element={<RequireRole role='dentist' />}>
            <Route path='/dentist-dashboard' element={<UserHome />} />
            <Route path='/dentist-praxen/:id' element={<UserPraxisListing />} />
            <Route path='/add-praxis' element={<AddPraxis />} />
            <Route path='/edit-praxis/:id' element={<EditPraxis />} />
          </Route>
          <Route element={<RequireRole role='patient' />}>
            <Route path='/patient-home' element={<UserHome />} />
            <Route path='/patient-appointments' element={<UserAppointments />} />
            <Route path='/patient-favorites' element={<UserFavorites />} />
          </Route>
          <Route path='/login' element={<LogIn />} />
          <Route path='/signup' element={<SignUp />} />
          <Route path='/forgot-password' element={<ForgotPassword />} />
          <Route path='/reset-password' element={<ResetPassword />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
