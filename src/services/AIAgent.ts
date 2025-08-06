import { User, Interaction } from '../App';
import { DatabaseService } from './DatabaseService';
import { WeatherService } from './WeatherService';
import { LanguageService } from './LanguageService';

interface AIResponse {
  text: string;
  context: {
    summary: string;
    dataSource: string;
    confidence: number;
    language: string;
  };
  sentiment: string;
}

export class AIAgent {
  
  static async processQuery(
    query: string, 
    user: User, 
    userHistory: Interaction[], 
    weatherData: any,
    language: string = 'en'
  ): Promise<AIResponse> {
    
    // Detect language if not provided
    if (language === 'auto') {
      language = await LanguageService.detectLanguage(query);
    }
    
    // Find similar past interactions for context
    const similarInteractions = await DatabaseService.findSimilarInteractions(query, user.id);
    
    // Analyze query intent and extract entities
    const intent = this.analyzeIntent(query);
    const entities = this.extractEntities(query);
    
    // Generate contextual response based on role and history
    let response = '';
    let context = {
      summary: '',
      dataSource: 'AI Model + Historical Data',
      confidence: 0.85,
      language: language
    };

    switch (user.role) {
      case 'farmer':
        response = await this.generateFarmerResponse(query, intent, entities, user, weatherData, similarInteractions, language);
        break;
      case 'lender':
        response = await this.generateLenderResponse(query, intent, entities, user, similarInteractions, language);
        break;
      case 'buyer':
        response = await this.generateBuyerResponse(query, intent, entities, user, similarInteractions, language);
        break;
    }

    // Add personalization based on history
    if (similarInteractions.length > 0) {
      response += this.addPersonalizedInsight(similarInteractions, query, language);
      context.summary = `Referenced ${similarInteractions.length} previous interactions for personalized advice`;
    } else {
      context.summary = 'Generated fresh response based on current context and role-specific knowledge';
    }

    // Translate response to user's language
    if (language !== 'en') {
      response = await LanguageService.translateText(response, language);
    }

    const sentiment = this.analyzeSentiment(response);

    return { text: response, context, sentiment };
  }

  private static analyzeIntent(query: string): string {
    const queryLower = query.toLowerCase();
    
    if (queryLower.includes('weather') || queryLower.includes('rain') || queryLower.includes('temperature')) {
      return 'weather_inquiry';
    }
    if (queryLower.includes('crop') || queryLower.includes('plant') || queryLower.includes('grow')) {
      return 'crop_guidance';
    }
    if (queryLower.includes('price') || queryLower.includes('market') || queryLower.includes('sell')) {
      return 'market_inquiry';
    }
    if (queryLower.includes('loan') || queryLower.includes('finance') || queryLower.includes('money')) {
      return 'financial_inquiry';
    }
    if (queryLower.includes('disease') || queryLower.includes('pest') || queryLower.includes('problem')) {
      return 'problem_diagnosis';
    }
    
    return 'general_inquiry';
  }

  private static extractEntities(query: string): any {
    const entities: any = {};
    const queryLower = query.toLowerCase();
    
    // Crop entities
    const crops = ['tomato', 'wheat', 'rice', 'corn', 'potato', 'onion', 'cotton', 'sugarcane'];
    crops.forEach(crop => {
      if (queryLower.includes(crop)) {
        entities.crop = crop;
      }
    });
    
    // Quantity entities
    const quantityMatch = query.match(/(\d+(?:\.\d+)?)\s*(kg|ton|acre|hectare)/i);
    if (quantityMatch) {
      entities.quantity = quantityMatch[1];
      entities.unit = quantityMatch[2];
    }

    // Time entities
    if (queryLower.includes('today') || queryLower.includes('now')) {
      entities.timeframe = 'immediate';
    } else if (queryLower.includes('week') || queryLower.includes('next')) {
      entities.timeframe = 'short_term';
    }

    return entities;
  }

  private static async generateFarmerResponse(
    query: string, 
    intent: string, 
    entities: any, 
    user: User, 
    weatherData: any, 
    similarInteractions: Interaction[],
    language: string = 'en'
  ): Promise<string> {
    
    const greeting = language === 'hi' ? 'नमस्ते' : 
                    language === 'te' ? 'నమస్కారం' : 
                    language === 'ta' ? 'வணக்கம்' : 'Hello';
    
    let response = `${greeting} ${user.name}! `;

    switch (intent) {
      case 'weather_inquiry':
        // Enhanced weather response with watering advice
        if (weatherData) {
          response += `Current weather in ${user.location}: ${weatherData.temperature}°C, ${weatherData.description}. `;
          response += `Humidity: ${weatherData.humidity}%, Rain probability: ${weatherData.rainProbability}%. `;
          
          // Smart watering advice based on weather and history
          const lastWatering = this.getLastWateringDate(similarInteractions);
          if (lastWatering) {
            const wateringAdvice = await WeatherService.getWateringAdvice(
              entities.crop || 'crops', 
              user.location, 
              lastWatering,
              language
            );
            response += wateringAdvice;
          } else {
            if (weatherData.rainProbability > 70) {
              response += "High chance of rain today. Skip watering and let nature do the work! ";
            } else if (weatherData.temperature > 35) {
              response += "Very hot day! Water early morning (6-8 AM) or late evening (6-8 PM). ";
            } else if (weatherData.temperature > 30) {
              response += "Hot weather. Evening watering is recommended. ";
            }
          }
          
          if (weatherData.humidity > 85) {
            response += "High humidity might increase disease risk. Ensure good air circulation around your plants. ";
          }
          
          // UV Index warning
          if (weatherData.uvIndex > 7) {
            response += "High UV index today. Protect yourself when working in fields. ";
          }
        } else {
          response += "I'd recommend checking local weather conditions before making farming decisions. ";
        }
        break;

      case 'crop_guidance':
        // Enhanced crop guidance with local context
        if (entities.crop) {
          response += `For ${entities.crop} cultivation, here's my advice: `;
          
          switch (entities.crop) {
            case 'tomato':
              response += "Tomatoes need well-drained soil with pH 6.0-6.8. ";
              if (weatherData && weatherData.humidity > 75) {
                response += "Current high humidity increases blight risk. Improve air circulation and avoid overhead watering. ";
              } else {
                response += "Water at soil level to prevent leaf diseases. ";
              }
              response += "Watch for early blight and mosaic virus. ";
              break;
            case 'wheat':
              response += "Wheat grows best in temperatures between 15-20°C. ";
              if (weatherData && weatherData.temperature > 25) {
                response += "Current temperature is high for wheat. Consider heat-resistant varieties. ";
              }
              response += "Ensure good drainage and apply nitrogen fertilizer at tillering stage. ";
              break;
            case 'rice':
              response += "Rice requires flooded fields during growing season. ";
              if (weatherData && weatherData.rainProbability > 60) {
                response += "Good rain expected - perfect for rice cultivation. ";
              }
              response += "Monitor for brown planthopper and blast disease. ";
              break;
            default:
              response += "Focus on soil preparation, proper spacing, and regular monitoring for pests and diseases. ";
          }
        } else {
          response += "For optimal crop growth, ensure proper soil preparation, adequate water supply, and regular pest monitoring. What specific crop are you growing? ";
        }
        break;

      case 'market_inquiry':
        // Enhanced market inquiry with real-time context
        response += "Current market trends suggest: ";
        if (entities.crop) {
          const priceRange = this.getCurrentMarketPrice(entities.crop, user.location);
          response += `${entities.crop} prices are ${priceRange} in ${user.location} markets. `;
          
          // Weather impact on prices
          if (weatherData && weatherData.rainProbability > 60) {
            response += "Expected rain might affect transportation and prices. Consider selling before heavy rains. ";
          }
        }
        response += "Check local mandi prices daily and consider direct buyer connections for better margins. ";
        break;

      case 'financial_inquiry':
        // Enhanced financial guidance
        response += "For agricultural loans, consider: KCC (Kisan Credit Card) for short-term needs, or term loans for equipment/land development. ";
        response += "Current interest rates are around 7-9%. ";
        response += "Required documents: Aadhaar, PAN, land records, income proof. ";
        response += "PM-KISAN beneficiaries get priority processing. ";
        break;

      case 'problem_diagnosis':
        // Enhanced problem diagnosis with image analysis simulation
        response += "For plant problems, I need more details. Can you describe the symptoms? ";
        response += "Common issues: ";
        response += "• Yellow leaves: Nutrient deficiency or overwatering ";
        response += "• Brown spots: Fungal diseases (common in high humidity) ";
        response += "• Wilting: Water stress or root problems ";
        response += "• Stunted growth: Soil pH or nutrient issues. ";
        
        if (weatherData && weatherData.humidity > 80) {
          response += "Current high humidity increases fungal disease risk. ";
        }
        break;

      default:
        response += "I'm here to help with farming, weather, markets, and financing. ";
        response += "You can ask about: watering schedule, crop diseases, market prices, weather forecast, or loan information. ";
        response += "What specific challenge are you facing? ";
    }

    return response;
  }

  private static async generateLenderResponse(
    query: string, 
    intent: string, 
    entities: any, 
    user: User, 
    similarInteractions: Interaction[],
    language: string = 'en'
  ): Promise<string> {
    
    const greeting = language === 'hi' ? 'नमस्ते' : 
                    language === 'te' ? 'నమస్కారం' : 
                    language === 'ta' ? 'வணக்கம்' : 'Hello';
    
    let response = `${greeting} ${user.name}! `;

    switch (intent) {
      case 'financial_inquiry':
        response += "For agricultural lending, consider these factors: ";
        response += "• Farmer's credit history and repayment capacity ";
        response += "• Crop type and market demand ";
        response += "• Weather patterns and risk assessment ";
        response += "• Collateral and insurance coverage. ";
        response += "Current default rates in agriculture are around 8-10%. Diversify your portfolio across different crops and regions. ";
        break;

      case 'market_inquiry':
        response += "Agricultural market analysis shows: ";
        response += "• Food grain production up 3% this year ";
        response += "• Export demand strong for rice and wheat ";
        response += "• Climate risks increasing, affecting crop yields ";
        response += "Consider seasonal lending patterns and crop insurance requirements. ";
        break;

      default:
        response += "I can help you with loan assessments, risk analysis, market trends, and regulatory compliance in agricultural lending. ";
        response += "What specific lending challenge can I assist you with? ";
    }

    return response;
  }

  private static async generateBuyerResponse(
    query: string, 
    intent: string, 
    entities: any, 
    user: User, 
    similarInteractions: Interaction[],
    language: string = 'en'
  ): Promise<string> {
    
    const greeting = language === 'hi' ? 'नमस्ते' : 
                    language === 'te' ? 'నమస్కారం' : 
                    language === 'ta' ? 'வணக்கம்' : 'Hello';
    
    let response = `${greeting} ${user.name}! `;

    switch (intent) {
      case 'market_inquiry':
        response += "Current market situation: ";
        if (entities.crop) {
          response += `${entities.crop} - ₹40-55/kg depending on quality and location. `;
          response += `Supply is moderate with good quality available from ${user.location} region. `;
        }
        response += "Prices expected to remain stable over next 2 weeks. Direct farmer connections available for bulk orders. ";
        break;

      case 'crop_guidance':
        if (entities.crop) {
          response += `For sourcing ${entities.crop}: `;
          response += "• Best harvest season is just starting ";
          response += "• Quality grades A and B available ";
          response += "• Minimum order quantity: 500kg ";
          response += "• Transportation can be arranged. ";
        }
        break;

      default:
        response += "I can help you find quality produce, negotiate prices, connect with farmers, and plan your procurement. ";
        response += "What type of produce are you looking to buy? ";
    }

    return response;
  }

  private static addPersonalizedInsight(similarInteractions: Interaction[], currentQuery: string, language: string = 'en'): string {
    const lastInteraction = similarInteractions[0];
    const timeDiff = Date.now() - new Date(lastInteraction.timestamp).getTime();
    const daysDiff = Math.floor(timeDiff / (1000 * 60 * 60 * 24));

    const insightPrefix = language === 'hi' ? '\n\n💡 हमारी पिछली बातचीत के आधार पर: ' :
                         language === 'te' ? '\n\n💡 మా మునుపటి సంభాషణల ఆధారంగా: ' :
                         language === 'ta' ? '\n\n💡 எங்கள் முந்தைய உரையாடல்களின் அடிப்படையில்: ' :
                         '\n\n💡 Based on our previous conversations: ';
    
    let insight = insightPrefix;
    
    if (daysDiff < 7) {
      const daysText = language === 'hi' ? `आपने ${daysDiff} दिन पहले ऐसा ही सवाल पूछा था। ` :
                      language === 'te' ? `మీరు ${daysDiff} రోజుల క్రితం ఇలాంటి ప్రశ్న అడిగారు. ` :
                      language === 'ta' ? `நீங்கள் ${daysDiff} நாட்களுக்கு முன்பு இதே போன்ற கேள்வி கேட்டீர்கள். ` :
                      `You asked a similar question ${daysDiff} days ago. `;
      insight += daysText;
    }
    
    // Extract key context from previous interactions
    if (lastInteraction.query.toLowerCase().includes('weather') && currentQuery.toLowerCase().includes('water')) {
      const practiceText = language === 'hi' ? 'पिछली बार आपने पानी देने से पहले मौसम की जांच की थी - यह बहुत अच्छी आदत है! ' :
                          language === 'te' ? 'గత సారి మీరు నీరు పోయడానికి ముందు వాతావరణ పరిస్థితులను తనిఖీ చేశారు - ఇది చాలా మంచి అలవాటు! ' :
                          language === 'ta' ? 'கடந்த முறை நீங்கள் தண்ணீர் ஊற்றுவதற்கு முன் வானிலை நிலவரங்களை சரிபார்த்தீர்கள் - இது மிகவும் நல்ல பழக்கம்! ' :
                          "Last time you checked weather conditions before watering - that's great practice! ";
      insight += practiceText;
    }
    
    if (similarInteractions.length > 2) {
      const planText = language === 'hi' ? 'मैं देख रहा हूं कि आप इस विषय पर विशेष ध्यान दे रहे हैं। क्या आप चाहते हैं कि मैं एक व्यक्तिगत कार्य योजना बनाऊं? ' :
                      language === 'te' ? 'మీరు ఈ విषయంపై ప్రత్యేక దృష్టి పెట్టుతున్నారని నేను గమనించాను. నేను వ్యక్తిగత కార్య ప్రణాళికను రూపొందించాలని మీరు అనుకుంటున్నారా? ' :
                      language === 'ta' ? 'நீங்கள் இந்த தலைப்பில் குறிப்பாக கவனம் செலுத்துவதை நான் கவனிக்கிறேன். நான் ஒரு தனிப்பட்ட செயல் திட்டத்தை உருவாக்க வேண்டுமா? ' :
                      `I notice you're particularly focused on this topic. Would you like me to create a personalized action plan? `;
      insight += planText;
    }

    return insight;
  }

  private static getLastWateringDate(interactions: Interaction[]): string | null {
    // Find the most recent watering-related interaction
    const wateringInteractions = interactions.filter(i => 
      i.query.toLowerCase().includes('water') || 
      i.response.toLowerCase().includes('watered')
    );
    
    if (wateringInteractions.length > 0) {
      return wateringInteractions[0].timestamp;
    }
    
    return null;
  }

  private static getCurrentMarketPrice(crop: string, location: string): string {
    // Simulate real-time market prices based on crop and location
    const basePrices: Record<string, number> = {
      'tomato': 45,
      'onion': 35,
      'potato': 25,
      'wheat': 22,
      'rice': 28,
      'cotton': 55,
      'sugarcane': 3.5 // per kg
    };
    
    const basePrice = basePrices[crop.toLowerCase()] || 40;
    const variation = Math.random() * 20 - 10; // ±10 variation
    const finalPrice = Math.max(basePrice + variation, basePrice * 0.7);
    
    return `₹${Math.round(finalPrice)}-${Math.round(finalPrice * 1.2)}/kg`;
  }
  private static analyzeSentiment(response: string): string {
    const positiveWords = ['great', 'excellent', 'good', 'success', 'profit', 'growth', 'healthy'];
    const negativeWords = ['problem', 'disease', 'risk', 'loss', 'damage', 'poor', 'low'];
    
    const responseLower = response.toLowerCase();
    const positiveCount = positiveWords.filter(word => responseLower.includes(word)).length;
    const negativeCount = negativeWords.filter(word => responseLower.includes(word)).length;
    
    if (positiveCount > negativeCount) return 'positive';
    if (negativeCount > positiveCount) return 'negative';
    return 'neutral';
  }
}