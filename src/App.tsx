import React, { useState, useEffect } from 'react';
import { Sprout, DollarSign, ShoppingCart, MessageCircle, Wifi, WifiOff } from 'lucide-react';
import { VoiceInterface } from './components/VoiceInterface';
import { ChatInterface } from './components/ChatInterface';
import { Dashboard } from './components/Dashboard';
import { DatabaseService } from './services/DatabaseService';
import { AIAgent } from './services/AIAgent';
import { WeatherService } from './services/WeatherService';
import { LanguageService } from './services/LanguageService';

export interface User {
  id: string;
  name: string;
  role: 'farmer' | 'lender' | 'buyer';
  location: string;
  joinedDate: string;
}

export interface Interaction {
  id: string;
  userId: string;
  query: string;
  response: string;
  timestamp: string;
  context: any;
  sentiment: string;
}

function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [showRoleSelection, setShowRoleSelection] = useState(true);
  const [interactions, setInteractions] = useState<Interaction[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [weatherData, setWeatherData] = useState<any>(null);
  const [currentLanguage, setCurrentLanguage] = useState('en');
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [userLocation, setUserLocation] = useState<string>('');

  useEffect(() => {
    // Monitor online/offline status
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    // Load user data and interactions from localStorage
    const savedUser = localStorage.getItem('currentUser');
    const savedLanguage = localStorage.getItem('preferredLanguage');
    
    if (savedUser) {
      const user = JSON.parse(savedUser);
      setCurrentUser(user);
      setShowRoleSelection(false);
      loadUserInteractions(user.id);
      setUserLocation(user.location);
      loadWeatherData(user.location);
    }
    
    if (savedLanguage) {
      setCurrentLanguage(savedLanguage);
    }
    
    // Try to get user's current location
    getCurrentLocation();
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const getCurrentLocation = async () => {
    try {
      const location = await WeatherService.getCurrentLocation();
      setUserLocation(location.location);
      if (currentUser) {
        loadWeatherData(location.location);
      }
    } catch (error) {
      console.log('Location access denied or unavailable');
    }
  };

  const loadUserInteractions = async (userId: string) => {
    const userInteractions = await DatabaseService.getUserInteractions(userId);
    setInteractions(userInteractions);
  };

  const loadWeatherData = async (location: string) => {
    const weather = await WeatherService.getWeatherData(location);
    setWeatherData(weather);
  };

  const handleRoleSelection = async (role: 'farmer' | 'lender' | 'buyer', name: string, location: string) => {
    const user: User = {
      id: `${role}_${Date.now()}`,
      name,
      role,
      location: location || userLocation || 'India',
      joinedDate: new Date().toISOString()
    };

    setCurrentUser(user);
    setShowRoleSelection(false);
    
    // Save user data
    localStorage.setItem('currentUser', JSON.stringify(user));
    await DatabaseService.createUser(user);
    
    // Load user interactions and weather data
    await loadUserInteractions(user.id);
    await loadWeatherData(user.location);
  };

  const handleNewQuery = async (query: string, isVoice: boolean = false, language?: string) => {
    if (!currentUser) return;

    const queryLanguage = language || currentLanguage;
    setIsLoading(true);
    
    try {
      // Detect language if query is in different language
      const detectedLanguage = await LanguageService.detectLanguage(query);
      const finalLanguage = detectedLanguage !== 'en' ? detectedLanguage : queryLanguage;
      
      // Get AI response
      const response = await AIAgent.processQuery(
        query, 
        currentUser, 
        interactions, 
        weatherData, 
        finalLanguage
      );
      
      // Create new interaction
      const newInteraction: Interaction = {
        id: `int_${Date.now()}`,
        userId: currentUser.id,
        query,
        response: response.text,
        timestamp: new Date().toISOString(),
        context: response.context,
        sentiment: response.sentiment
      };

      // Save interaction
      await DatabaseService.saveInteraction(newInteraction);
      
      // Update local state
      setInteractions(prev => [...prev, newInteraction]);

      // Text-to-speech for response if it was a voice query
      if (isVoice && 'speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(response.text);
        
        // Set appropriate voice for language
        const voices = speechSynthesis.getVoices();
        const voice = voices.find(v => v.lang.startsWith(finalLanguage));
        if (voice) utterance.voice = voice;
        
        utterance.rate = 0.8;
        utterance.pitch = 1;
        speechSynthesis.speak(utterance);
      }
    } catch (error) {
      console.error('Error processing query:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLanguageChange = (language: string) => {
    setCurrentLanguage(language);
    localStorage.setItem('preferredLanguage', language);
  };

  const handleLogout = () => {
    localStorage.removeItem('currentUser');
    setCurrentUser(null);
    setShowRoleSelection(true);
    setInteractions([]);
    setWeatherData(null);
  };

  if (showRoleSelection) {
    return (
      <RoleSelection 
        onRoleSelect={handleRoleSelection} 
        currentLanguage={currentLanguage}
        onLanguageChange={handleLanguageChange}
        userLocation={userLocation}
        isOnline={isOnline}
      />
    );
  }

  if (!currentUser) {
    return <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 flex items-center justify-center">
      <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-green-500"></div>
    </div>;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 relative">
      {/* Connection Status Indicator */}
      <div className="fixed top-4 right-4 z-50">
        <div className={`flex items-center space-x-2 px-3 py-1 rounded-full text-sm ${
          isOnline 
            ? 'bg-green-100 text-green-700' 
            : 'bg-orange-100 text-orange-700'
        }`}>
          {isOnline ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
          <span>{isOnline ? 'Online' : 'Offline'}</span>
        </div>
      </div>
      
      <div className="container mx-auto px-4 py-6 max-w-7xl">
        {/* Header */}
        <div className="mb-8 bg-white rounded-2xl shadow-lg p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="p-3 bg-green-100 rounded-xl">
                {currentUser.role === 'farmer' && <Sprout className="w-8 h-8 text-green-600" />}
                {currentUser.role === 'lender' && <DollarSign className="w-8 h-8 text-blue-600" />}
                {currentUser.role === 'buyer' && <ShoppingCart className="w-8 h-8 text-orange-600" />}
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-800">
                  {currentLanguage === 'hi' ? `वापसी पर स्वागत, ${currentUser.name}!` :
                   currentLanguage === 'te' ? `తిరిగి స్వాగతం, ${currentUser.name}!` :
                   currentLanguage === 'ta' ? `மீண்டும் வரவேற்கிறோம், ${currentUser.name}!` :
                   `Welcome back, ${currentUser.name}!`}
                </h1>
                <p className="text-gray-600 capitalize">
                  {currentUser.role} • {currentUser.location}
                  {!isOnline && (
                    <span className="ml-2 text-orange-600 text-sm">
                      ({currentLanguage === 'hi' ? 'ऑफ़लाइन मोड' :
                        currentLanguage === 'te' ? 'ఆఫ్‌లైన్ మోడ్' :
                        currentLanguage === 'ta' ? 'ஆஃப்லைன் பயன்முறை' :
                        'Offline Mode'})
                    </span>
                  )}
                </p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
            >
              {currentLanguage === 'hi' ? 'भूमिका बदलें' :
               currentLanguage === 'te' ? 'పాత్రను మార్చండి' :
               currentLanguage === 'ta' ? 'பாத்திரத்தை மாற்றவும்' :
               'Switch Role'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Dashboard */}
          <div className="lg:col-span-1">
            <Dashboard 
              user={currentUser} 
              interactions={interactions} 
              weatherData={weatherData} 
            />
          </div>

          {/* Chat Interface */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl shadow-lg h-[600px] flex flex-col">
              <div className="p-6 border-b border-gray-100">
                <h2 className="text-xl font-semibold text-gray-800 flex items-center">
                  <MessageCircle className="w-5 h-5 mr-2" />
                  {currentLanguage === 'hi' ? 'AI कृषि सहायक' :
                   currentLanguage === 'te' ? 'AI వ్యవసాయ సహాయకుడు' :
                   currentLanguage === 'ta' ? 'AI விவசாய உதவியாளர்' :
                   'AI Agricultural Assistant'}
                </h2>
                <p className="text-gray-600 mt-1">
                  {currentLanguage === 'hi' ? 'खेती, वित्त या बाजार के बारे में कुछ भी पूछें' :
                   currentLanguage === 'te' ? 'వ్యవసాయం, ఫైనాన్స్ లేదా మార్కెట్ల గురించి ఏదైనా అడగండి' :
                   currentLanguage === 'ta' ? 'விவசாயம், நிதி அல்லது சந்தைகள் பற்றி எதையும் கேளுங்கள்' :
                   'Ask anything about farming, finance, or markets'}
                </p>
              </div>

              <ChatInterface 
                interactions={interactions} 
                isLoading={isLoading}
                onNewQuery={handleNewQuery}
                currentLanguage={currentLanguage}
              />

              <VoiceInterface 
                onVoiceQuery={handleNewQuery}
                currentLanguage={currentLanguage}
                onLanguageChange={handleLanguageChange}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface RoleSelectionProps {
  onRoleSelect: (role: 'farmer' | 'lender' | 'buyer', name: string, location: string) => void;
  currentLanguage: string;
  onLanguageChange: (language: string) => void;
  userLocation: string;
  isOnline: boolean;
}

function RoleSelection({ onRoleSelect, currentLanguage, onLanguageChange, userLocation, isOnline }: RoleSelectionProps) {
  const [selectedRole, setSelectedRole] = useState<'farmer' | 'lender' | 'buyer' | null>(null);
  const [name, setName] = useState('');
  const [location, setLocation] = useState(userLocation || '');

  const roles = [
    {
      id: 'farmer' as const,
      title: currentLanguage === 'hi' ? 'किसान' :
             currentLanguage === 'te' ? 'రైతు' :
             currentLanguage === 'ta' ? 'விவசாயி' : 'Farmer',
      description: currentLanguage === 'hi' ? 'फसल की सिफारिशें, मौसम की जानकारी और खेती का मार्गदर्शन प्राप्त करें' :
                   currentLanguage === 'te' ? 'పంట సిఫార్సులు, వాతావరణ అంతర్దృష్టులు మరియు వ్యవసాయ మార్గదర్శకత్వం పొందండి' :
                   currentLanguage === 'ta' ? 'பயிர் பரிந்துரைகள், வானிலை நுண்ணறிவுகள் மற்றும் விவசாய வழிகாட்டுதலைப் பெறுங்கள்' :
                   'Get crop recommendations, weather insights, and farming guidance',
      icon: Sprout,
      color: 'green',
      gradient: 'from-green-400 to-emerald-500'
    },
    {
      id: 'lender' as const,
      title: currentLanguage === 'hi' ? 'ऋणदाता' :
             currentLanguage === 'te' ? 'రుణదాత' :
             currentLanguage === 'ta' ? 'கடன் வழங்குபவர்' : 'Lender',
      description: currentLanguage === 'hi' ? 'वित्तीय अंतर्दृष्टि, जोखिम मूल्यांकन और ऋण के अवसरों तक पहुंच प्राप्त करें' :
                   currentLanguage === 'te' ? 'ఆర్థిక అంతర్దృష్టులు, రిస్క్ అసెస్‌మెంట్ మరియు రుణ అవకాశాలను యాక్సెస్ చేయండి' :
                   currentLanguage === 'ta' ? 'நிதி நுண்ணறிவுகள், இடர் மதிப்பீடு மற்றும் கடன் வாய்ப்புகளை அணுகவும்' :
                   'Access financial insights, risk assessment, and lending opportunities',
      icon: DollarSign,
      color: 'blue',
      gradient: 'from-blue-400 to-cyan-500'
    },
    {
      id: 'buyer' as const,
      title: currentLanguage === 'hi' ? 'खरीदार' :
             currentLanguage === 'te' ? 'కొనుగోలుదారు' :
             currentLanguage === 'ta' ? 'வாங்குபவர்' : 'Buyer',
      description: currentLanguage === 'hi' ? 'गुणवत्तापूर्ण उत्पाद, बाजार की कीमतें और आपूर्तिकर्ता कनेक्शन खोजें' :
                   currentLanguage === 'te' ? 'నాణ్యమైన ఉత్పత్తులు, మార్కెట్ ధరలు మరియు సప్లయర్ కనెక్షన్‌లను కనుగొనండి' :
                   currentLanguage === 'ta' ? 'தரமான பொருட்கள், சந்தை விலைகள் மற்றும் சப்ளையர் இணைப்புகளைக் கண்டறியவும்' :
                   'Find quality produce, market prices, and supplier connections',
      icon: ShoppingCart,
      color: 'orange',
      gradient: 'from-orange-400 to-red-500'
    }
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedRole && name && location) {
      onRoleSelect(selectedRole, name, location);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-blue-50 to-orange-50 flex items-center justify-center p-4 relative">
      {/* Connection Status */}
      <div className="fixed top-4 right-4 z-50">
        <div className={`flex items-center space-x-2 px-3 py-1 rounded-full text-sm ${
          isOnline 
            ? 'bg-green-100 text-green-700' 
            : 'bg-orange-100 text-orange-700'
        }`}>
          {isOnline ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
          <span>{isOnline ? 'Online' : 'Offline'}</span>
        </div>
      </div>
      
      <div className="max-w-4xl w-full">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-800 mb-4">
            🌾 {currentLanguage === 'hi' ? 'स्मार्ट कृषि सहायक' :
                 currentLanguage === 'te' ? 'స్మార్ట్ వ్యవసాయ సహాయకుడు' :
                 currentLanguage === 'ta' ? 'ஸ்மார்ட் விவசாய உதவியாளர்' :
                 'Smart Agri Assistant'}
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            {currentLanguage === 'hi' ? 'कृषि, वित्त और बाजार की जानकारी के लिए आपका बुद्धिमान साथी। व्यक्तिगत मार्गदर्शन प्राप्त करने के लिए अपनी भूमिका चुनें।' :
             currentLanguage === 'te' ? 'వ్యవసాయం, ఫైనాన్స్ మరియు మార్కెట్ అంతర్దృష్టుల కోసం మీ తెలివైన సహచరుడు. వ్యక్తిగతీకరించిన మార్గదర్శకత్వం పొందడానికి మీ పాత్రను ఎంచుకోండి.' :
             currentLanguage === 'ta' ? 'விவசாயம், நிதி மற்றும் சந்தை நுண்ணறிவுகளுக்கான உங்கள் அறிவார்ந்த துணை. தனிப்பயனாக்கப்பட்ட வழிகாட்டுதலைப் பெற உங்கள் பாத்திரத்தைத் தேர்ந்தெடுக்கவும்.' :
             'Your intelligent companion for agriculture, finance, and market insights. Choose your role to get personalized guidance.'}
          </p>
        </div>

        {!selectedRole ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {roles.map((role) => {
              const Icon = role.icon;
              return (
                <div
                  key={role.id}
                  onClick={() => setSelectedRole(role.id)}
                  className="bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer transform hover:scale-105 group"
                >
                  <div className={`h-32 bg-gradient-to-r ${role.gradient} rounded-t-2xl flex items-center justify-center`}>
                    <Icon className="w-16 h-16 text-white group-hover:scale-110 transition-transform" />
                  </div>
                  <div className="p-6">
                    <h3 className="text-2xl font-bold text-gray-800 mb-2">{role.title}</h3>
                    <p className="text-gray-600 leading-relaxed">{role.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md mx-auto">
            <div className="text-center mb-6">
              <div className={`inline-flex p-4 bg-gradient-to-r ${roles.find(r => r.id === selectedRole)?.gradient} rounded-xl mb-4`}>
                {React.createElement(roles.find(r => r.id === selectedRole)!.icon, {
                  className: "w-8 h-8 text-white"
                })}
              </div>
              <h2 className="text-2xl font-bold text-gray-800">
                {currentLanguage === 'hi' ? 'स्वागत है' :
                 currentLanguage === 'te' ? 'స్వాగతం' :
                 currentLanguage === 'ta' ? 'வரவேற்கிறோம்' :
                 'Welcome'}, {roles.find(r => r.id === selectedRole)?.title}!
              </h2>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {currentLanguage === 'hi' ? 'आपका नाम' :
                   currentLanguage === 'te' ? 'మీ పేరు' :
                   currentLanguage === 'ta' ? 'உங்கள் பெயர்' :
                   'Your Name'}
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  placeholder={currentLanguage === 'hi' ? 'अपना पूरा नाम दर्ज करें' :
                              currentLanguage === 'te' ? 'మీ పూర్తి పేరును నమోదు చేయండి' :
                              currentLanguage === 'ta' ? 'உங்கள் முழு பெயரை உள்ளிடவும்' :
                              'Enter your full name'}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {currentLanguage === 'hi' ? 'स्थान' :
                   currentLanguage === 'te' ? 'స్థానం' :
                   currentLanguage === 'ta' ? 'இடம்' :
                   'Location'}
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  placeholder={currentLanguage === 'hi' ? 'शहर, राज्य/देश' :
                              currentLanguage === 'te' ? 'నగరం, రాష్ట్రం/దేశం' :
                              currentLanguage === 'ta' ? 'நகரம், மாநிலம்/நாடு' :
                              'City, State/Country'}
                  required
                />
              </div>

              <div className="flex space-x-3">
                <button
                  type="button"
                  onClick={() => setSelectedRole(null)}
                  className="flex-1 py-3 px-4 border border-gray-300 rounded-xl hover:bg-gray-50 transition-colors"
                >
                  {currentLanguage === 'hi' ? 'वापस' :
                   currentLanguage === 'te' ? 'వెనుకకు' :
                   currentLanguage === 'ta' ? 'பின்னால்' :
                   'Back'}
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 px-4 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl hover:from-green-600 hover:to-emerald-700 transition-all duration-200"
                >
                  {currentLanguage === 'hi' ? 'जारी रखें' :
                   currentLanguage === 'te' ? 'కొనసాగించు' :
                   currentLanguage === 'ta' ? 'தொடரவும்' :
                   'Continue'}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;