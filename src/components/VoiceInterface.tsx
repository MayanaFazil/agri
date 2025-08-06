import React, { useState, useEffect } from 'react';
import { Mic, MicOff, Volume2, Globe } from 'lucide-react';
import { LanguageService, LanguageOption } from '../services/LanguageService';

interface VoiceInterfaceProps {
  onVoiceQuery: (query: string, isVoice: boolean, language?: string) => void;
  currentLanguage: string;
  onLanguageChange: (language: string) => void;
}

export function VoiceInterface({ onVoiceQuery, currentLanguage, onLanguageChange }: VoiceInterfaceProps) {
  const [isListening, setIsListening] = useState(false);
  const [recognition, setRecognition] = useState<SpeechRecognition | null>(null);
  const [transcript, setTranscript] = useState('');
  const [showLanguageSelector, setShowLanguageSelector] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    // Monitor online status
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognitionInstance = new SpeechRecognition();
      
      recognitionInstance.continuous = false;
      recognitionInstance.interimResults = true;
      
      // Set language based on current selection
      const selectedLang = LanguageService.getLanguageByCode(currentLanguage);
      recognitionInstance.lang = selectedLang?.speechCode || 'en-IN';

      recognitionInstance.onresult = (event) => {
        const current = event.resultIndex;
        const transcript = event.results[current][0].transcript;
        setTranscript(transcript);
        
        if (event.results[current].isFinal) {
          onVoiceQuery(transcript, true, currentLanguage);
          setTranscript('');
        }
      };

      recognitionInstance.onend = () => {
        setIsListening(false);
      };

      recognitionInstance.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
      };

      setRecognition(recognitionInstance);
    }
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [onVoiceQuery, currentLanguage]);

  const startListening = () => {
    if (recognition) {
      // Update language before starting
      const selectedLang = LanguageService.getLanguageByCode(currentLanguage);
      recognition.lang = selectedLang?.speechCode || 'en-IN';
      
      setIsListening(true);
      recognition.start();
    }
  };

  const stopListening = () => {
    if (recognition) {
      recognition.stop();
    }
  };

  const testTextToSpeech = () => {
    if ('speechSynthesis' in window) {
      const messages = {
        'hi': 'नमस्ते! मैं आपका स्मार्ट कृषि सहायक हूं। आज मैं आपकी कैसे मदद कर सकता हूं?',
        'te': 'నమస్కారం! నేను మీ స్మార్ట్ వ్యవసాయ సహాయకుడిని. ఈరోజు నేను మీకు ఎలా సహాయం చేయగలను?',
        'ta': 'வணக்கம்! நான் உங்கள் ஸ்மார்ட் விவசாய உதவியாளர். இன்று நான் உங்களுக்கு எப்படி உதவ முடியும்?',
        'en': "Hello! I'm your Smart Agriculture Assistant. How can I help you today?"
      };
      
      const message = messages[currentLanguage as keyof typeof messages] || messages['en'];
      const utterance = new SpeechSynthesisUtterance(message);
      
      // Set voice language
      const selectedLang = LanguageService.getLanguageByCode(currentLanguage);
      if (selectedLang) {
        const voices = speechSynthesis.getVoices();
        const voice = voices.find(v => v.lang.startsWith(selectedLang.speechCode.split('-')[0]));
        if (voice) utterance.voice = voice;
      }
      
      utterance.rate = 0.8;
      utterance.pitch = 1;
      speechSynthesis.speak(utterance);
    }
  };

  if (!recognition) {
    return (
      <div className="p-4 border-t border-gray-100 bg-gray-50 rounded-b-2xl space-y-3">
        <div className="flex items-center justify-between">
          <LanguageSelector 
            currentLanguage={currentLanguage}
            onLanguageChange={onLanguageChange}
            showSelector={showLanguageSelector}
            setShowSelector={setShowLanguageSelector}
          />
          <p className="text-sm text-gray-500">
            Voice recognition not supported
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 border-t border-gray-100 bg-gray-50 rounded-b-2xl space-y-3">
      {/* Connection Status */}
      {!isOnline && (
        <div className="flex items-center justify-center p-2 bg-orange-100 rounded-lg">
          <div className="w-2 h-2 bg-orange-500 rounded-full mr-2"></div>
          <span className="text-sm text-orange-700">
            Limited connectivity - Basic features available
          </span>
        </div>
      )}
      
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          {/* Language Selector */}
          <LanguageSelector 
            currentLanguage={currentLanguage}
            onLanguageChange={onLanguageChange}
            showSelector={showLanguageSelector}
            setShowSelector={setShowLanguageSelector}
          />
          
          <button
            onClick={isListening ? stopListening : startListening}
            className={`p-3 rounded-full transition-all duration-200 ${
              isListening
                ? 'bg-red-500 hover:bg-red-600 text-white animate-pulse'
                : 'bg-green-500 hover:bg-green-600 text-white'
            }`}
            title={isListening ? 'Stop listening' : 'Start voice input'}
          >
            {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          <button
            onClick={testTextToSpeech}
            className="p-3 bg-blue-500 hover:bg-blue-600 text-white rounded-full transition-colors disabled:bg-gray-300"
            title="Test text-to-speech"
            disabled={!isOnline && currentLanguage !== 'en'}
          >
            <Volume2 className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 mx-4">
          {isListening && (
            <div className="flex items-center">
              <div className="flex space-x-1 mr-3">
                <div className="w-1 h-4 bg-red-500 rounded-full animate-pulse"></div>
                <div className="w-1 h-6 bg-red-500 rounded-full animate-pulse delay-75"></div>
                <div className="w-1 h-8 bg-red-500 rounded-full animate-pulse delay-150"></div>
                <div className="w-1 h-6 bg-red-500 rounded-full animate-pulse delay-300"></div>
                <div className="w-1 h-4 bg-red-500 rounded-full animate-pulse delay-450"></div>
              </div>
              <span className="text-sm text-gray-600">
                {currentLanguage === 'hi' ? 'सुन रहा हूं...' :
                 currentLanguage === 'te' ? 'వింటున్నాను...' :
                 currentLanguage === 'ta' ? 'கேட்டுக்கொண்டிருக்கிறேன்...' :
                 'Listening...'}
              </span>
            </div>
          )}
          {transcript && (
            <p className="text-sm text-gray-700 italic">"{transcript}"</p>
          )}
        </div>

        <div className="text-right">
          <p className="text-xs text-gray-500">
            {isListening ? 
              (currentLanguage === 'hi' ? 'अब बोलें' :
               currentLanguage === 'te' ? 'ఇప్పుడు మాట్లాడండి' :
               currentLanguage === 'ta' ? 'இப்போது பேசுங்கள்' :
               'Speak now') :
              (currentLanguage === 'hi' ? 'माइक दबाएं' :
               currentLanguage === 'te' ? 'మైక్ నొక్కండి' :
               currentLanguage === 'ta' ? 'மைக் அழுத்தவும்' :
               'Click mic to start')
            }
          </p>
          <p className="text-xs text-gray-400 mt-1">
            {LanguageService.getLanguageByCode(currentLanguage)?.nativeName}
          </p>
        </div>
      </div>
    </div>
  );
}

interface LanguageSelectorProps {
  currentLanguage: string;
  onLanguageChange: (language: string) => void;
  showSelector: boolean;
  setShowSelector: (show: boolean) => void;
}

function LanguageSelector({ currentLanguage, onLanguageChange, showSelector, setShowSelector }: LanguageSelectorProps) {
  const currentLang = LanguageService.getLanguageByCode(currentLanguage);
  
  return (
    <div className="relative">
      <button
        onClick={() => setShowSelector(!showSelector)}
        className="flex items-center space-x-2 p-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
        title="Select Language"
      >
        <Globe className="w-4 h-4 text-gray-600" />
        <span className="text-sm font-medium text-gray-700">
          {currentLang?.nativeName || 'English'}
        </span>
      </button>
      
      {showSelector && (
        <div className="absolute bottom-full left-0 mb-2 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-64 overflow-y-auto">
          <div className="p-2">
            <p className="text-xs text-gray-500 mb-2 px-2">Select your language:</p>
            {LanguageService.SUPPORTED_LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                onClick={() => {
                  onLanguageChange(lang.code);
                  setShowSelector(false);
                }}
                className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors ${
                  currentLanguage === lang.code
                    ? 'bg-green-100 text-green-800'
                    : 'hover:bg-gray-100 text-gray-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium">{lang.nativeName}</span>
                  <span className="text-xs text-gray-500">{lang.name}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}