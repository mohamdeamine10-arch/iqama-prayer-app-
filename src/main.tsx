import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

class StartupErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Iqama application render failure:', error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <main dir="rtl" style={{ minHeight: '100vh', boxSizing: 'border-box', padding: 24, background: '#07130F', color: '#FAF8F5', fontFamily: 'Arial, sans-serif', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 14 }}>
          <h2 style={{ color: '#E5C358', fontSize: 22, margin: 0 }}>تعذر تشغيل تطبيق إقامة</h2>
          <pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', fontSize: 12, lineHeight: 1.7, color: '#D9CCA7' }}>{this.state.error.message}{'\n'}{this.state.error.stack || ''}</pre>
          <p style={{ fontSize: 13, lineHeight: 1.8 }}>صوّر هذه الرسالة وأرسلها للدعم لتحديد سبب المشكلة.</p>
        </main>
      );
    }
    return this.props.children;
  }
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Iqama startup failed: #root element is missing');
}

createRoot(rootElement).render(
  <React.StrictMode>
    <StartupErrorBoundary>
      <App />
    </StartupErrorBoundary>
  </React.StrictMode>
);
