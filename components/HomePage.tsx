import React from 'react';
import { Page } from '../types';
import { MusicIcon, BookIcon } from '../constants';

interface HomePageProps {
  onNavigate: (page: Page) => void;
}

const HomePage: React.FC<HomePageProps> = ({ onNavigate }) => {
  return (
    <div className="text-center flex flex-col items-center justify-center min-h-[80vh]">
      <header className="mb-12">
        <h1 className="text-5xl font-bold text-slate-900 mb-2">English Learning Hub</h1>
        <p className="text-lg text-slate-600">Choose a material to start studying</p>
      </header>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-4xl">
        <button
          onClick={() => onNavigate('audio')}
          className="bg-white p-8 rounded-xl shadow-lg hover:shadow-2xl transition-shadow duration-300 ease-in-out flex flex-col items-center justify-center text-blue-600 hover:text-blue-800 transform hover:-translate-y-1"
        >
          {MusicIcon}
          <span className="text-2xl font-semibold">Listen to Audio</span>
        </button>
        <button
          onClick={() => onNavigate('text')}
          className="bg-white p-8 rounded-xl shadow-lg hover:shadow-2xl transition-shadow duration-300 ease-in-out flex flex-col items-center justify-center text-green-600 hover:text-green-800 transform hover:-translate-y-1"
        >
          {BookIcon}
          <span className="text-2xl font-semibold">Read Materials</span>
        </button>
      </div>
    </div>
  );
};

export default HomePage;