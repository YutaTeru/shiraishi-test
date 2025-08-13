import React, { useState } from 'react';
import { Page } from './types';
import HomePage from './components/HomePage';
import AudioPage from './components/AudioPage';
import TextPage from './components/TextPage';

const App: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<Page>('home');

  const navigateTo = (page: Page) => {
    setCurrentPage(page);
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'audio':
        return <AudioPage onBack={() => navigateTo('home')} />;
      case 'text':
        return <TextPage onBack={() => navigateTo('home')} />;
      case 'home':
      default:
        return <HomePage onNavigate={navigateTo} />;
    }
  };

  return (
    <div className="bg-slate-100 text-slate-800 min-h-screen font-sans">
      <main className="container mx-auto p-4 sm:p-8">
        {renderPage()}
      </main>
    </div>
  );
};

export default App;