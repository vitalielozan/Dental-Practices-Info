import { StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { persistor, store } from '@/state/store.js';
import { ToastContainer, Zoom } from 'react-toastify';
import Loader from './components/Loader.jsx';

import 'react-toastify/dist/ReactToastify.css';
import './index.css';
import '@/services/i18n.js';

import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <PersistGate loading={null} persistor={persistor}>
        <Suspense fallback={<Loader />}>
          <App />
        </Suspense>

        <ToastContainer
          position='top-center'
          autoClose={3000}
          transition={Zoom}
        />
      </PersistGate>
    </Provider>
  </StrictMode>,
);
