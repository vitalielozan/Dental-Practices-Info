import { StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { store } from '@/state/store.js';
import { ToastContainer, Zoom } from 'react-toastify/unstyled';
import Loader from './components/Loader.jsx';

import 'react-toastify/dist/ReactToastify.css';
import './index.css';
import '@/services/i18n.js';

import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <Suspense fallback={<Loader route />}>
        <App />
      </Suspense>

      <ToastContainer
        position='top-center'
        autoClose={3000}
        transition={Zoom}
      />
    </Provider>
  </StrictMode>,
);
