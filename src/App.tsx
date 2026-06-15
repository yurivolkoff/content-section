import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';

import { NewsListScreen } from './screens/NewsListScreen';
import { ArticlesListScreen } from './screens/ArticlesListScreen';
import { NewsCardScreen } from './screens/NewsCardScreen';
import { ArticleCardScreen } from './screens/ArticleCardScreen';
import { ToastHost } from './components/ui/Toast';

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<Navigate to="/news" replace />} />
        <Route path="/news" element={<NewsListScreen />} />
        <Route path="/news/:slug" element={<NewsCardScreen />} />
        <Route path="/articles" element={<ArticlesListScreen />} />
        <Route path="/articles/:slug" element={<ArticleCardScreen />} />
        <Route path="*" element={<Navigate to="/news" replace />} />
      </Routes>
      <ToastHost />
    </>
  );
}
