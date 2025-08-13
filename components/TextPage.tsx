import React from 'react';
import { BackArrowIcon } from '../constants';

interface TextPageProps {
    onBack: () => void;
}

const TextPage: React.FC<TextPageProps> = ({ onBack }) => {
  return (
    <div className="max-w-4xl mx-auto">
      <button
        onClick={onBack}
        className="inline-flex items-center px-4 py-2 bg-slate-200 text-slate-700 font-semibold rounded-lg hover:bg-slate-300 transition-colors duration-200 mb-8 shadow-sm"
      >
        {BackArrowIcon}
        Back to Home
      </button>
      <div className="bg-white p-8 rounded-xl shadow-lg">
        <h2 className="text-3xl font-bold text-slate-900 mb-6 border-b pb-4">Reading Materials</h2>
        <div className="text-center py-12">
            <p className="text-slate-500 text-lg">ここに教材が表示されます。</p>
        </div>
      </div>
    </div>
  );
};

export default TextPage;
