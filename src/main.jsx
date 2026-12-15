import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { Provider } from 'react-redux';
import store from './states/store.js';
import { ThemeProvider } from './context/ThemeContext';
import { installApiFetch } from './services/apiFetch';

// Every fetch() to ESS-API sends the HttpOnly login cookie (must run before anything calls the API)
installApiFetch();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <ThemeProvider>
        <App />
      </ThemeProvider>
    </Provider>
  </StrictMode>,
)
