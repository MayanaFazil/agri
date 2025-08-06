// Language Service for Indian regional languages
export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
  speechCode: string;
}

export class LanguageService {
  static readonly SUPPORTED_LANGUAGES: LanguageOption[] = [
    { code: 'hi', name: 'Hindi', nativeName: 'हिंदी', speechCode: 'hi-IN' },
    { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', speechCode: 'te-IN' },
    { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', speechCode: 'ta-IN' },
    { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', speechCode: 'bn-IN' },
    { code: 'mr', name: 'Marathi', nativeName: 'मराठी', speechCode: 'mr-IN' },
    { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', speechCode: 'gu-IN' },
    { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', speechCode: 'kn-IN' },
    { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', speechCode: 'ml-IN' },
    { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', speechCode: 'pa-IN' },
    { code: 'or', name: 'Odia', nativeName: 'ଓଡ଼ିଆ', speechCode: 'or-IN' },
    { code: 'as', name: 'Assamese', nativeName: 'অসমীয়া', speechCode: 'as-IN' },
    { code: 'ur', name: 'Urdu', nativeName: 'اردو', speechCode: 'ur-IN' },
    { code: 'en', name: 'English', nativeName: 'English', speechCode: 'en-IN' }
  ];

  static getLanguageByCode(code: string): LanguageOption | undefined {
    return this.SUPPORTED_LANGUAGES.find(lang => lang.code === code);
  }

  static async translateText(text: string, targetLanguage: string): Promise<string> {
    // In production, integrate with Google Translate API or Azure Translator
    // For demo, return simulated translations for common phrases
    
    if (targetLanguage === 'en') return text;
    
    const translations = this.getCommonTranslations(targetLanguage);
    
    // Check if we have a direct translation
    for (const [english, translated] of Object.entries(translations)) {
      if (text.toLowerCase().includes(english.toLowerCase())) {
        return text.replace(new RegExp(english, 'gi'), translated);
      }
    }
    
    // For demo purposes, add language indicator
    const langName = this.getLanguageByCode(targetLanguage)?.nativeName || targetLanguage;
    return `[${langName}] ${text}`;
  }

  static async detectLanguage(text: string): Promise<string> {
    // Simple language detection based on script
    if (/[\u0900-\u097F]/.test(text)) return 'hi'; // Devanagari (Hindi)
    if (/[\u0C00-\u0C7F]/.test(text)) return 'te'; // Telugu
    if (/[\u0B80-\u0BFF]/.test(text)) return 'ta'; // Tamil
    if (/[\u0980-\u09FF]/.test(text)) return 'bn'; // Bengali
    if (/[\u0C80-\u0CFF]/.test(text)) return 'kn'; // Kannada
    if (/[\u0D00-\u0D7F]/.test(text)) return 'ml'; // Malayalam
    if (/[\u0A00-\u0A7F]/.test(text)) return 'pa'; // Gurmukhi (Punjabi)
    if (/[\u0B00-\u0B7F]/.test(text)) return 'or'; // Odia
    if (/[\u0A80-\u0AFF]/.test(text)) return 'gu'; // Gujarati
    if (/[\u0600-\u06FF]/.test(text)) return 'ur'; // Arabic script (Urdu)
    
    return 'en'; // Default to English
  }

  private static getCommonTranslations(language: string): Record<string, string> {
    const translations: Record<string, Record<string, string>> = {
      'hi': {
        'Hello': 'नमस्ते',
        'Weather': 'मौसम',
        'Crop': 'फसल',
        'Water': 'पानी',
        'Today': 'आज',
        'Tomorrow': 'कल',
        'Rain': 'बारिश',
        'Temperature': 'तापमान',
        'Humidity': 'नमी',
        'Good': 'अच्छा',
        'Bad': 'बुरा',
        'Yes': 'हाँ',
        'No': 'नहीं',
        'Thank you': 'धन्यवाद'
      },
      'te': {
        'Hello': 'నమస్కారం',
        'Weather': 'వాతావరణం',
        'Crop': 'పంట',
        'Water': 'నీరు',
        'Today': 'ఈరోజు',
        'Tomorrow': 'రేపు',
        'Rain': 'వర్షం',
        'Temperature': 'ఉష్ణోగ్రత',
        'Humidity': 'తేమ',
        'Good': 'మంచిది',
        'Bad': 'చెడ్డది',
        'Yes': 'అవును',
        'No': 'లేదు',
        'Thank you': 'ధన్యవాదాలు'
      },
      'ta': {
        'Hello': 'வணக்கம்',
        'Weather': 'வானிலை',
        'Crop': 'பயிர்',
        'Water': 'தண்ணீர்',
        'Today': 'இன்று',
        'Tomorrow': 'நாளை',
        'Rain': 'மழை',
        'Temperature': 'வெப்பநிலை',
        'Humidity': 'ஈரப்பதம்',
        'Good': 'நல்லது',
        'Bad': 'கெட்டது',
        'Yes': 'ஆம்',
        'No': 'இல்லை',
        'Thank you': 'நன்றி'
      }
    };

    return translations[language] || {};
  }

  static getOfflineTranslations(language: string): Record<string, string> {
    // Essential offline translations for limited connectivity
    const offlineTranslations: Record<string, Record<string, string>> = {
      'hi': {
        'watering_advice': 'आपने कल पानी दिया था। आज बारिश हो सकती है, इसलिए पानी न दें।',
        'weather_hot': 'आज बहुत गर्मी है। शाम को पानी दें।',
        'weather_humid': 'आज नमी ज्यादा है। पौधों में हवा का प्रवाह बनाए रखें।',
        'crop_disease': 'पत्तियों पर धब्बे दिख रहे हैं। कवकनाशी का छिड़काव करें।',
        'market_price': 'आज बाजार में टमाटर ₹40-50 प्रति किलो मिल रहा है।'
      },
      'te': {
        'watering_advice': 'మీరు నిన్న నీరు పోశారు. ఈరోజు వర్షం రావచ్చు, కాబట్టి నీరు పోయవద్దు.',
        'weather_hot': 'ఈరోజు చాలా వేడిమిగా ఉంది. సాయంత్రం నీరు పోయండి.',
        'weather_humid': 'ఈరోజు తేమ ఎక్కువగా ఉంది. మొక్కల చుట్టూ గాలి వీచేలా చూడండి.',
        'crop_disease': 'ఆకులపై మచ్చలు కనిపిస్తున్నాయి. శిలీంద్రనాశిని చల్లండి.',
        'market_price': 'ఈరోజు మార్కెట్‌లో టమాటో ₹40-50 కిలోకు లభిస్తుంది.'
      },
      'ta': {
        'watering_advice': 'நீங்கள் நேற்று தண்ணீர் ஊற்றினீர்கள். இன்று மழை வரலாம், எனவே தண்ணீர் ஊற்ற வேண்டாம்.',
        'weather_hot': 'இன்று மிகவும் வெப்பமாக உள்ளது. மாலையில் தண்ணீர் ஊற்றுங்கள்.',
        'weather_humid': 'இன்று ஈரப்பதம் அதிகம். செடிகளுக்கு காற்று வீசும்படி பார்த்துக் கொள்ளுங்கள்.',
        'crop_disease': 'இலைகளில் புள்ளிகள் தெரிகின்றன. பூஞ்சைக் கொல்லி தெளியுங்கள்.',
        'market_price': 'இன்று சந்தையில் தக்காளி ₹40-50 கிலோவுக்கு கிடைக்கிறது.'
      }
    };

    return offlineTranslations[language] || {};
  }
}