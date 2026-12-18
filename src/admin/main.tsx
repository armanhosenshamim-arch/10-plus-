import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AppErrorBoundary } from '../components/AppErrorBoundary.tsx';
import '../index.css';
import { AdminApp } from './AdminApp';

const adminRootEl = document.getElementById('admin-root');
if (adminRootEl) {
  createRoot(adminRootEl).render(
    <StrictMode>
      <AppErrorBoundary title="Admin Panel Error">
        <AdminApp />
      </AppErrorBoundary>
    </StrictMode>
  );
}
