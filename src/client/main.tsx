import '@fontsource-variable/schibsted-grotesk/index.css';
import './styles/index.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from './app.tsx';
import { LanguageProvider } from './i18n/language.tsx';
import { noticeAt, NoticePage } from './ui/notice-page.tsx';

const notice = noticeAt(location.pathname);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LanguageProvider>{notice ? <NoticePage name={notice} /> : <App />}</LanguageProvider>
  </StrictMode>,
);
