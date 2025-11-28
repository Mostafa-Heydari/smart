

import React, { useState } from 'react';
import type { Room } from '../types';
import { getRoomSuggestion } from '../services/geminiService';
import Icon from './Icon';
import { useFeedback } from '../contexts/FeedbackContext';

interface SuggestionBoxProps {
  rooms: Room[];
  onSuggestion: (roomId: string | null) => void;
}

const SuggestionBox: React.FC<SuggestionBoxProps> = ({ rooms, onSuggestion }) => {
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [suggestion, setSuggestion] = useState<{ recommendation: string; reason: string } | null>(null);
  const { showFeedback } = useFeedback();

  const handleGetSuggestion = async () => {
    if (!query.trim()) return;
    setIsLoading(true);
    setSuggestion(null);
    onSuggestion(null);

    try {
      const result = await getRoomSuggestion(query, rooms);
      setSuggestion(result);
      if(result?.recommendation) {
        onSuggestion(result.recommendation);
      }
    } catch (err: any) {
      showFeedback({ type: 'error', message: err.message || 'خطایی در ارتباط با دستیار هوشمند رخ داد.' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-200 mb-8">
      <div className="flex items-center mb-4">
        <Icon name="sparkles" className="w-7 h-7 text-indigo-500 me-3" />
        <h2 className="text-xl font-bold text-gray-800">دستیار هوشمند رزرو</h2>
      </div>
      <p className="text-gray-600 mb-4">
        نیازهای خود را به زبان فارسی بنویسید تا بهترین اتاق به شما پیشنهاد شود.
        <br/>
        مثال: <span className="font-mono bg-gray-100 p-1 rounded text-sm">"یک اتاق برای ۸ نفر با ویدئو کنفرانس"</span>
      </p>
      <div className="flex flex-col sm:flex-row gap-4">
        <textarea
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="درخواست خود را اینجا وارد کنید..."
          rows={2}
          className="flex-grow p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-shadow"
          disabled={isLoading}
        />
        <button
          onClick={handleGetSuggestion}
          disabled={isLoading || !query.trim()}
          className="px-6 py-3 text-base font-semibold text-white bg-indigo-600 rounded-lg shadow-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-indigo-400 disabled:cursor-wait transition-all duration-200 flex items-center justify-center"
        >
          {isLoading ? (
            <>
              <svg className="animate-spin -ms-1 me-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              در حال پردازش...
            </>
          ) : (
            'دریافت پیشنهاد'
          )}
        </button>
      </div>
      {suggestion && (
        <div className={`mt-4 p-4 rounded-lg border ${suggestion.recommendation ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'}`}>
          <p className={`${suggestion.recommendation ? 'text-emerald-800' : 'text-amber-800'}`}>{suggestion.reason}</p>
        </div>
      )}
    </div>
  );
};

export default SuggestionBox;