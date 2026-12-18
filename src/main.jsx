import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { BenchProvider } from './state/BenchStore';
import { FocusTimerProvider } from './state/FocusTimer';
import { ToastProvider } from './state/Toasts';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BenchProvider>
      <ToastProvider>
        <FocusTimerProvider>
          <App />
        </FocusTimerProvider>
      </ToastProvider>
    </BenchProvider>
  </StrictMode>,
);
