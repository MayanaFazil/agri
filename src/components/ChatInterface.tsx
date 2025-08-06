import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User } from 'lucide-react';
import { Interaction } from '../App';

interface ChatInterfaceProps {
  interactions: Interaction[];
  isLoading: boolean;
  onNewQuery: (query: string) => void;
  currentLanguage: string;
}

export function ChatInterface({ interactions, isLoading, onNewQuery, currentLanguage }: ChatInterfaceProps) {
  const [query, setQuery] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(scrollToBottom, [interactions]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim() && !isLoading) {
      onNewQuery(query);
      setQuery('');
    }
  };

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <>
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {interactions.length === 0 ? (
          <div className="text-center py-12">
            <Bot className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-600 mb-2">
              {currentLanguage === 'hi' ? 'आपके AI सहायक में आपका स्वागत है!' :
               currentLanguage === 'te' ? 'మీ AI అసిస్టెంట్‌కు స్వాగతం!' :
               currentLanguage === 'ta' ? 'உங்கள் AI உதவியாளருக்கு வரவேற்கிறோம்!' :
               'Welcome to your AI Assistant!'}
            </h3>
            <p className="text-gray-500 max-w-md mx-auto">
              {currentLanguage === 'hi' ? 'फसलों, मौसम, बाजार की कीमतों, ऋण या खेती की तकनीकों के बारे में मुझसे कुछ भी पूछें। मैं व्यक्तिगत सलाह देने के लिए हमारी बातचीत को याद रखूंगा।' :
               currentLanguage === 'te' ? 'పంటలు, వాతావరణం, మార్కెట్ ధరలు, రుణాలు లేదా వ్యవసాయ పద్ధతుల గురించి నన్ను ఏదైనా అడగండి. వ్యక్తిగతీకరించిన సలహా ఇవ్వడానికి నేను మా సంభాషణను గుర్తుంచుకుంటాను.' :
               currentLanguage === 'ta' ? 'பயிர்கள், வானிலை, சந்தை விலைகள், கடன்கள் அல்லது விவசாய நுட்பங்கள் பற்றி என்னிடம் எதையும் கேளுங்கள். தனிப்பயனாக்கப்பட்ட ஆலோசனை வழங்க நான் எங்கள் உரையாடலை நினைவில் வைத்துக் கொள்வேன்.' :
               'Ask me anything about crops, weather, market prices, loans, or farming techniques. I\'ll remember our conversation to give you personalized advice.'}
            </p>
          </div>
        ) : (
          interactions.map((interaction) => (
            <div key={interaction.id} className="space-y-4">
              {/* User Message */}
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 p-2 bg-blue-100 rounded-full">
                  <User className="w-4 h-4 text-blue-600" />
                </div>
                <div className="flex-1">
                  <div className="bg-blue-50 rounded-2xl rounded-tl-sm p-4">
                    <p className="text-gray-800">{interaction.query}</p>
                  </div>
                  <p className="text-xs text-gray-500 mt-1 ml-2">
                    {formatTime(interaction.timestamp)}
                  </p>
                </div>
              </div>

              {/* AI Response */}
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 p-2 bg-green-100 rounded-full">
                  <Bot className="w-4 h-4 text-green-600" />
                </div>
                <div className="flex-1">
                  <div className="bg-green-50 rounded-2xl rounded-tl-sm p-4">
                    <p className="text-gray-800 whitespace-pre-wrap">{interaction.response}</p>
                    {interaction.context && (
                      <div className="mt-3 pt-3 border-t border-green-200">
                        <p className="text-sm text-green-700">
                          💡 <strong>Context:</strong> {interaction.context.summary}
                        </p>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-between mt-1 ml-2">
                    <p className="text-xs text-gray-500">
                      {formatTime(interaction.timestamp)}
                    </p>
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      interaction.sentiment === 'positive' ? 'bg-green-100 text-green-700' :
                      interaction.sentiment === 'negative' ? 'bg-red-100 text-red-700' :
                      'bg-gray-100 text-gray-700'
                    }`}>
                      {interaction.sentiment}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}

        {isLoading && (
          <div className="flex items-start space-x-3">
            <div className="flex-shrink-0 p-2 bg-green-100 rounded-full">
              <Bot className="w-4 h-4 text-green-600" />
            </div>
            <div className="flex-1">
              <div className="bg-green-50 rounded-2xl rounded-tl-sm p-4">
                <div className="flex space-x-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-bounce delay-75"></div>
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-bounce delay-150"></div>
                </div>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="p-6 border-t border-gray-100">
        <div className="flex space-x-3">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={currentLanguage === 'hi' ? 'फसलों, मौसम, कीमतों, ऋण के बारे में पूछें...' :
                        currentLanguage === 'te' ? 'పంటలు, వాతావరణం, ధరలు, రుణాల గురించి అడగండి...' :
                        currentLanguage === 'ta' ? 'பயிர்கள், வானிலை, விலைகள், கடன்கள் பற்றி கேளுங்கள்...' :
                        'Ask about crops, weather, prices, loans...'}
            className="flex-1 px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={!query.trim() || isLoading}
            className="px-6 py-3 bg-green-500 hover:bg-green-600 disabled:bg-gray-300 text-white rounded-xl transition-colors flex items-center"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </form>
    </>
  );
}