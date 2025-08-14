

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import StatusDisplay from '../components/StatusDisplay';

// Separate components for better maintainability
const products = {
  "1001": { name: "Laptop", price: 50000 },
  "1002": { name: "Smartphone", price: 20000 },
  "1003": { name: "Headphones", price: 2000 },
};

// Enhanced number words mapping with better Hindi support
const numberWords = {
  // English numbers
  'zero': 0, 'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5,
  'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10,
  
  // Common speech recognition errors
  'won': 1, 'to': 2, 'too': 2, 'tree': 3, 'for': 4, 'fore': 4, 'ate': 8,
  
  // Hindi numbers (simplified for better recognition)
  'ek': 1, 'aik': 1, 'aek': 1,
  'do': 2, 'dho': 2,
  'teen': 3, 'tin': 3, 'tien': 3,
  'char': 4, 'chaar': 4,
  'panch': 5, 'paanch': 5, 'punch': 5,
  'che': 6, 'chhe': 6, 'chah': 6,
  'sat': 7, 'saat': 7, 'saath': 7,
  'aat': 8, 'aath': 8, 'aaath': 8,
  'no': 9, 'nau': 9, 'nao': 9,
  'dis': 10, 'das': 10, 'des': 10
};

// Improved Levenshtein distance calculation
function levenshteinDistance(str1, str2) {
  if (str1.length === 0) return str2.length;
  if (str2.length === 0) return str1.length;
  
  const matrix = Array(str2.length + 1).fill(null).map(() => Array(str1.length + 1).fill(null));
  
  for (let i = 0; i <= str1.length; i++) matrix[0][i] = i;
  for (let j = 0; j <= str2.length; j++) matrix[j][0] = j;
  
  for (let j = 1; j <= str2.length; j++) {
    for (let i = 1; i <= str1.length; i++) {
      const cost = str1[i - 1] === str2[j - 1] ? 0 : 1;
      matrix[j][i] = Math.min(
        matrix[j][i - 1] + 1,     // deletion
        matrix[j - 1][i] + 1,     // insertion
        matrix[j - 1][i - 1] + cost // substitution
      );
    }
  }
  
  return matrix[str2.length][str1.length];
}

// Enhanced quantity parsing with distance-based matching
function parseQuantity(transcript) {
  if (!transcript) return null;
  
  const cleanTranscript = transcript.toLowerCase().trim();
  console.log('Parsing quantity from:', cleanTranscript);
  
  // Strategy 1: Direct number extraction
  const directNumbers = cleanTranscript.match(/\d+/g);
  if (directNumbers) {
    for (const numStr of directNumbers) {
      const num = parseInt(numStr);
      if (num >= 1 && num <= 20) {
        console.log('Direct number found:', num);
        return num;
      }
    }
  }
  
  // Strategy 2: Exact word match
  const words = cleanTranscript.split(/\s+/);
  for (const word of words) {
    const cleanWord = word.replace(/[^a-z0-9]/g, '');
    if (numberWords[cleanWord] !== undefined) {
      const value = numberWords[cleanWord];
      if (value >= 1 && value <= 20) {
        console.log('Exact word match:', cleanWord, '=', value);
        return value;
      }
    }
  }
  
  // Strategy 3: Distance-based fuzzy matching
  let bestMatch = { word: null, value: null, distance: Infinity };
  
  for (const [numberWord, value] of Object.entries(numberWords)) {
    if (value >= 1 && value <= 20) {
      // Check each word in transcript
      for (const word of words) {
        if (word.length >= 2) {
          const distance = levenshteinDistance(word, numberWord);
          const maxLength = Math.max(word.length, numberWord.length);
          const similarity = 1 - (distance / maxLength);
          
          // Use similarity threshold based on word length
          const threshold = word.length <= 3 ? 0.6 : 0.7;
          
          if (similarity >= threshold && distance < bestMatch.distance) {
            bestMatch = { word: numberWord, value, distance, similarity };
          }
        }
      }
      
      // Check entire transcript
      const fullDistance = levenshteinDistance(cleanTranscript, numberWord);
      const fullMaxLength = Math.max(cleanTranscript.length, numberWord.length);
      const fullSimilarity = 1 - (fullDistance / fullMaxLength);
      
      if (fullSimilarity >= 0.7 && fullDistance < bestMatch.distance) {
        bestMatch = { word: numberWord, value, distance: fullDistance, similarity: fullSimilarity };
      }
    }
  }
  
  if (bestMatch.value !== null) {
    console.log('Fuzzy match found:', bestMatch);
    return bestMatch.value;
  }
  
  console.log('No quantity detected from:', cleanTranscript);
  return null;
}

// Custom hook for speech recognition
 export  function useSpeechRecognition() {
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  
  const recognition = useMemo(() => {
    if (!window.SpeechRecognition && !window.webkitSpeechRecognition) {
      return null;
    }
    const rec = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
    rec.continuous = false;
    rec.interimResults = false;
    rec.maxAlternatives = 3; // Get multiple alternatives
    return rec;
  }, []);

  const startListening = useCallback((language, callback, options = {}) => {
    if (!recognition) {
      alert('Speech recognition not supported');
      return;
    }

    const { retryCount = 0, maxRetries = 2 } = options;
    
    // Stop any ongoing recognition
    try {
      recognition.stop();
    } catch (e) {
      console.log('No ongoing recognition to stop');
    }

    // Clean up event handlers
    recognition.onresult = null;
    recognition.onerror = null;
    recognition.onend = null;

    recognition.lang = language === 'Hindi' ? 'hi-IN' : 'en-US';
    setIsListening(true);
    setIsProcessing(false);
    
    recognition.onresult = (event) => {
      console.log('Recognition results:', event.results.length);
      
      // Try all alternatives if available
      let bestResult = null;
      for (let i = 0; i < event.results[0].length; i++) {
        const transcript = event.results[0][i].transcript;
        console.log(`Alternative ${i}:`, transcript, 'confidence:', event.results[0][i].confidence);
        
        if (!bestResult || event.results[0][i].confidence > bestResult.confidence) {
          bestResult = {
            transcript: transcript.trim(),
            confidence: event.results[0][i].confidence
          };
        }
      }
      
      setIsListening(false);
      setIsProcessing(true);
      
      setTimeout(() => {
        setIsProcessing(false);
        callback(bestResult.transcript, bestResult.confidence);
      }, 300);
    };

    recognition.onerror = (err) => {
      console.error('Recognition error:', err.error);
      setIsListening(false);
      setIsProcessing(false);
      
      if (err.error === 'network' && retryCount < maxRetries) {
        console.log(`Retrying due to network error, attempt: ${retryCount + 1}`);
        setTimeout(() => {
          startListening(language, callback, { retryCount: retryCount + 1, maxRetries });
        }, 1000);
      } else if (err.error !== 'no-speech' && err.error !== 'aborted') {
        // Let parent handle error
        callback(null, 0, err.error);
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    try {
      recognition.start();
    } catch (err) {
      console.error('Failed to start recognition:', err);
      setIsListening(false);
      setIsProcessing(false);
    }
  }, [recognition]);

  const stopListening = useCallback(() => {
    if (recognition) {
      recognition.stop();
    }
    setIsListening(false);
    setIsProcessing(false);
  }, [recognition]);

  return { startListening, stopListening, isListening, isProcessing };
}

// Custom hook for text-to-speech
function useTextToSpeech() {
  const [isSpeaking, setIsSpeaking] = useState(false);

  const speak = useCallback((text, language) => {
    return new Promise((resolve) => {
      if (!window.speechSynthesis) {
        resolve();
        return;
      }
      
      window.speechSynthesis.cancel();
      setIsSpeaking(true);
      
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = language === 'Hindi' ? 'hi-IN' : 'en-IN';
      utterance.rate = 0.9;
      utterance.pitch = 1;
      utterance.volume = 1;
      
      utterance.onend = () => {
        setIsSpeaking(false);
        resolve();
      };
      
      utterance.onerror = () => {
        setIsSpeaking(false);
        resolve();
      };
      
      window.speechSynthesis.speak(utterance);
    });
  }, []);

  return { speak, isSpeaking };
}



function QuantityInput({ language, onQuantityConfirmed, onRetry }) {
  const { startListening, isListening, isProcessing } = useSpeechRecognition();
  const { speak } = useTextToSpeech();
  const [attempts, setAttempts] = useState(0);
  const [currentQuestion, setCurrentQuestion] = useState('');
  
  const askForQuantity = useCallback((attemptNum = 0) => {
    setAttempts(attemptNum);
    
    let prompt;
    if (attemptNum === 0) {
      prompt = language === 'Hindi' 
        ? 'आप कितनी मात्रा चाहते हैं? एक से दस तक?' 
        : 'How many do you want? From one to ten?';
    } else if (attemptNum === 1) {
      prompt = language === 'Hindi' 
        ? 'कृपया मात्रा बताएं। जैसे एक, दो, तीन।' 
        : 'Please tell quantity. Like one, two, three.';
    } else {
      prompt = language === 'Hindi' 
        ? 'एक से पांच तक कोई संख्या बताएं।' 
        : 'Say any number from one to five.';
    }
    
    setCurrentQuestion(prompt);
    speak(prompt, language).then(() => {
      startListening(language, (transcript, confidence, error) => {
        if (error) {
          console.log('Speech recognition error:', error);
          if (attemptNum < 2) {
            setTimeout(() => askForQuantity(attemptNum + 1), 1000);
          } else {
            onRetry();
          }
          return;
        }
        
        if (!transcript) {
          if (attemptNum < 2) {
            setTimeout(() => askForQuantity(attemptNum + 1), 1000);
          }
          return;
        }
        
        console.log('Processing quantity transcript:', transcript, 'confidence:', confidence);
        const quantity = parseQuantity(transcript);
        
        if (quantity && quantity >= 1 && quantity <= 20) {
          console.log('Valid quantity detected:', quantity);
          
          const confirmation = language === 'Hindi'
            ? `${quantity} पीस? ठीक है?`
            : `${quantity} pieces? Is that correct?`;
          
          setCurrentQuestion(confirmation);
          speak(confirmation, language).then(() => {
            startListening(language, (confirmTranscript) => {
              if (confirmTranscript) {
                const lower = confirmTranscript.toLowerCase();
                const isYes = lower.includes('yes') || lower.includes('हां') || 
                             lower.includes('ok') || lower.includes('correct') ||
                             lower.includes('right') || lower.includes('ठीक');
                
                if (isYes) {
                  onQuantityConfirmed(quantity);
                } else {
                  askForQuantity(0); // Start over
                }
              }
            });
          });
        } else {
          console.log('Invalid quantity, attempt:', attemptNum);
          if (attemptNum < 2) {
            setTimeout(() => askForQuantity(attemptNum + 1), 1000);
          } else {
            // Provide simple options after 3 attempts
            const optionsPrompt = language === 'Hindi'
              ? 'कृपया 1, 2, 3, 4, या 5 बोलें।'
              : 'Please say 1, 2, 3, 4, or 5.';
            
            setCurrentQuestion(optionsPrompt);
            speak(optionsPrompt, language).then(() => {
              startListening(language, (simpleTranscript) => {
                if (simpleTranscript) {
                  const simpleQuantity = parseQuantity(simpleTranscript);
                  if (simpleQuantity && simpleQuantity >= 1 && simpleQuantity <= 5) {
                    onQuantityConfirmed(simpleQuantity);
                  } else {
                    onRetry();
                  }
                }
              });
            });
          }
        }
      });
    });
  }, [language, startListening, speak, onQuantityConfirmed, onRetry]);

  useEffect(() => {
    askForQuantity(0);
  }, [askForQuantity]);

  return (
    <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20">
      <h3 className="text-xl font-semibold text-white mb-4 flex items-center">
        <span className="mr-2">🔢</span> Quantity Selection
      </h3>
      
      <div className="text-center">
        <div className="mb-4">
          <div className={`w-16 h-16 mx-auto rounded-full flex items-center justify-center text-2xl ${
            isListening ? 'bg-red-500 animate-pulse' : isProcessing ? 'bg-yellow-500' : 'bg-green-500'
          }`}>
            {isListening ? '🎤' : isProcessing ? '⏳' : '✓'}
          </div>
        </div>
        
        <p className="text-white/80 mb-2">{currentQuestion}</p>
        <p className="text-white/60 text-sm">Attempt: {attempts + 1}/3</p>
        
        <div className="mt-4 flex justify-center space-x-2">
          {[1, 2, 3, 4, 5].map(num => (
            <button
              key={num}
              onClick={() => onQuantityConfirmed(num)}
              className="w-10 h-10 bg-white/20 hover:bg-white/30 rounded-lg text-white font-semibold transition-all"
            >
              {num}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}


function VoiceShoppingApp() {
  const [page, setPage] = useState('product');
  const [language, setLanguage] = useState(null);
  const [name, setName] = useState('');
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [price, setPrice] = useState(0);
  const [currentStep, setCurrentStep] = useState('language');
  const [currentQuestion, setCurrentQuestion] = useState('');
  
  const { startListening, isListening, isProcessing } = useSpeechRecognition();
  const { speak, isSpeaking } = useTextToSpeech();

  // Calculate price whenever productId or quantity changes
  useEffect(() => {
    if (productId && quantity && products[productId]) {
      const product = products[productId];
      const qty = parseInt(quantity);
      if (product && !isNaN(qty) && qty > 0) {
        setPrice(product.price * qty);
      }
    }
  }, [productId, quantity]);

  const selectLanguage = useCallback(() => {
    setCurrentStep('language');
    const prompt = 'What language do you prefer? Hindi or English?';
    setCurrentQuestion(prompt);
    
    speak(prompt, 'English').then(() => {
      startListening('English', (transcript) => {
        if (transcript) {
          const lower = transcript.toLowerCase();
          const lang = lower.includes('hindi') || lower.includes('हिंदी') ? 'Hindi' : 'English';
          setLanguage(lang);
          
          const greeting = lang === 'Hindi' 
            ? 'नमस्ते, हमारे स्टोर में आपका स्वागत है!' 
            : 'Hello, welcome to our store!';
          
          setCurrentQuestion(greeting);
          speak(greeting, lang).then(() => {
            setTimeout(() => askForName(lang), 500);
          });
        }
      });
    });
  }, [speak, startListening]);

  const askForName = useCallback((lang) => {
    setCurrentStep('name');
    const prompt = lang === 'Hindi' ? 'आपका नाम क्या है?' : 'What is your name?';
    setCurrentQuestion(prompt);
    
    speak(prompt, lang).then(() => {
      startListening(lang, (transcript) => {
        if (transcript) {
          setName(transcript);
          const thanks = lang === 'Hindi' 
            ? `धन्यवाद ${transcript}!` 
            : `Thank you ${transcript}!`;
          
          setCurrentQuestion(thanks);
          speak(thanks, lang).then(() => {
            setTimeout(() => askForProductId(lang), 500);
          });
        }
      });
    });
  }, [speak, startListening]);

  const askForProductId = useCallback((lang) => {
    setCurrentStep('productId');
    const prompt = lang === 'Hindi' 
      ? 'कृपया प्रोडक्ट आईडी बताएं ' 
      : 'Please provide product ID';
    
    setCurrentQuestion(prompt);
    speak(prompt, lang).then(() => {
      startListening(lang, (transcript) => {
        if (transcript) {
          console.log('Product ID transcript:', transcript);
          
          // Check for exact match
          const exactMatch = Object.keys(products).find(id => transcript.includes(id));
          if (exactMatch) {
            setProductId(exactMatch);
            setCurrentStep('quantity');
            return;
          }
          
          // Parse number and construct ID
          const parsedNum = parseQuantity(transcript);
          const fullId = parsedNum ? `100${parsedNum}` : null;
          
          if (fullId && products[fullId]) {
            setProductId(fullId);
            setCurrentStep('quantity');
          } else {
            const error = lang === 'Hindi' 
              ? 'कृपया सही प्रोडक्ट आईडी बताएं।' 
              : 'Please provide correct product ID.';
            
            setCurrentQuestion(error);
            speak(error, lang).then(() => {
              setTimeout(() => askForProductId(lang), 500);
            });
          }
        }
      });
    });
  }, [speak, startListening]);

  const handleQuantityConfirmed = useCallback((qty) => {
    setQuantity(qty.toString());
    const product = products[productId];
    const totalPrice = product.price * qty;
    
    const summary = language === 'Hindi'
      ? `${qty} ${product.name}, कुल कीमत ${totalPrice} रुपये। धन्यवाद!`
      : `${qty} ${product.name}, total price ${totalPrice} rupees. Thank you!`;
    
    setCurrentQuestion(summary);
    speak(summary, language).then(() => {
      setPage('checkout');
    });
  }, [productId, language, speak]);

  const handleRetry = useCallback(() => {
    if (language) {
      askForProductId(language);
    } else {
      selectLanguage();
    }
  }, [language, askForProductId, selectLanguage]);

  const startShopping = useCallback(() => {
    selectLanguage();
  }, [selectLanguage]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 relative overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0 opacity-20">
        <div className="absolute top-10 left-10 w-72 h-72 bg-purple-500 rounded-full mix-blend-multiply filter blur-xl animate-pulse"></div>
        <div className="absolute top-10 right-10 w-72 h-72 bg-yellow-500 rounded-full mix-blend-multiply filter blur-xl animate-pulse"></div>
        <div className="absolute -bottom-8 left-20 w-72 h-72 bg-pink-500 rounded-full mix-blend-multiply filter blur-xl animate-pulse"></div>
      </div>

      <div className="relative z-10 flex flex-col items-center p-6 min-h-screen">
        {/* Voice Activation Button */}
        <button
          onClick={startShopping}
          className={`fixed top-6 right-6 p-4 rounded-full text-white shadow-2xl transform transition-all duration-300 hover:scale-110 ${
            isListening 
              ? 'bg-gradient-to-r from-red-500 to-pink-500 animate-pulse scale-110' 
              : 'bg-gradient-to-r from-blue-500 to-purple-600 hover:from-purple-600 hover:to-blue-500'
          } z-20`}
          disabled={isProcessing}
        >
          <div className="text-3xl">
            {isListening ? '🔴' : '🎙️'}
          </div>
          {isListening && (
            <div className="absolute inset-0 rounded-full border-4 border-white animate-ping"></div>
          )}
        </button>

        <StatusDisplay 
          currentStep={currentStep}
          isListening={isListening}
          isProcessing={isProcessing}
          currentQuestion={currentQuestion}
          language={language}
        />

        {/* Product Selection Page */}
        {page === 'product' && (
          <div className="w-full max-w-md">
            <div className="bg-black/20 backdrop-blur-xl rounded-3xl p-8 border border-white/10 shadow-2xl">
              <div className="text-center mb-8">
                <div className="w-20 h-20 mx-auto mb-4 bg-gradient-to-r from-blue-400 to-purple-600 rounded-full flex items-center justify-center text-3xl">
                  🛒
                </div>
                <h1 className="text-3xl font-light text-white mb-2">AI Shopping</h1>
                <p className="text-white/60">Voice-powered shopping experience</p>
              </div>

              <div className="space-y-6">
                <div className="relative">
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full p-4 bg-white/10 border border-white/20 rounded-2xl text-white placeholder-white/50 focus:outline-none focus:border-blue-400 backdrop-blur-sm transition-all"
                  />
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-white/40">👤</div>
                </div>

                <div className="relative">
                  <input
                    type="text"
                    value={productId}
                    onChange={(e) => setProductId(e.target.value)}
                    placeholder="Product ID (1001, 1002, 1003)"
                    className="w-full p-4 bg-white/10 border border-white/20 rounded-2xl text-white placeholder-white/50 focus:outline-none focus:border-blue-400 backdrop-blur-sm transition-all"
                  />
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-white/40">🏷️</div>
                </div>

                {currentStep === 'quantity' && language && productId && (
                  <QuantityInput
                    language={language}
                    onQuantityConfirmed={handleQuantityConfirmed}
                    onRetry={handleRetry}
                  />
                )}

                <div className="relative">
                  <input
                    type="text"
                    value={price ? `₹${price.toLocaleString()}` : ''}
                    readOnly
                    placeholder="Total Price"
                    className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl text-green-400 placeholder-white/50 backdrop-blur-sm"
                  />
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-green-400">💰</div>
                </div>
              </div>
            </div>

            {/* Product Showcase */}
            <div className="mt-8 grid grid-cols-3 gap-4">
              {Object.entries(products).map(([id, product]) => (
                <div
                  key={id}
                  onClick={() => setProductId(id)}
                  className={`bg-white/10 backdrop-blur-sm rounded-xl p-3 cursor-pointer transition-all hover:scale-105 hover:bg-white/20 border ${
                    productId === id ? 'border-blue-400' : 'border-white/20'
                  }`}
                >
                  <div className="text-center">
                    <div className="text-2xl mb-2">
                      {id === '1001' ? '💻' : id === '1002' ? '📱' : '🎧'}
                    </div>
                    <div className="text-white text-xs font-medium">{product.name}</div>
                    <div className="text-green-400 text-xs">₹{product.price.toLocaleString()}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Checkout Page */}
        {page === 'checkout' && (
          <div className="w-full max-w-2xl">
            <div className="bg-black/20 backdrop-blur-xl rounded-3xl p-8 border border-white/10 shadow-2xl">
              <div className="text-center mb-8">
                <div className="w-20 h-20 mx-auto mb-4 bg-gradient-to-r from-green-400 to-blue-600 rounded-full flex items-center justify-center text-3xl">
                  ✅
                </div>
                <h1 className="text-3xl font-light text-white mb-2">Order Confirmed</h1>
                <p className="text-white/60">Your order has been placed successfully</p>
              </div>

              {productId && products[productId] && (
                <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 mb-6 border border-white/20">
                  <h2 className="text-xl font-semibold text-white mb-4 flex items-center">
                    <span className="mr-2">📦</span> Order Summary
                  </h2>
                  <div className="space-y-3 text-white/80">
                    <div className="flex justify-between items-center">
                      <span>Customer:</span>
                      <span className="font-medium">{name}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>Product:</span>
                      <span className="font-medium">{products[productId].name}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>Quantity:</span>
                      <span className="font-medium">{quantity}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>Unit Price:</span>
                      <span className="font-medium">₹{products[productId].price.toLocaleString()}</span>
                    </div>
                    <hr className="border-white/20" />
                    <div className="flex justify-between items-center font-semibold text-green-400 text-lg">
                      <span>Total:</span>
                      <span>₹{price.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              )}

              <div className="text-center">
                <button
                  onClick={() => {
                    setPage('product');
                    setCurrentStep('language');
                    setName('');
                    setProductId('');
                    setQuantity('');
                    setPrice(0);
                    setLanguage(null);
                  }}
                  className="px-8 py-3 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-2xl font-semibold hover:from-purple-600 hover:to-blue-500 transform transition-all duration-200 hover:scale-105 shadow-lg"
                >
                  Start New Order 🛒
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Progress Indicator */}
        <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 bg-black/30 backdrop-blur-lg rounded-full px-6 py-3 border border-white/20">
          <div className="flex items-center space-x-4 text-white/70 text-sm">
            <div className={`w-2 h-2 rounded-full ${currentStep === 'language' ? 'bg-blue-400' : 'bg-white/30'}`}></div>
            <div className={`w-2 h-2 rounded-full ${currentStep === 'name' ? 'bg-blue-400' : 'bg-white/30'}`}></div>
            <div className={`w-2 h-2 rounded-full ${currentStep === 'productId' ? 'bg-blue-400' : 'bg-white/30'}`}></div>
            <div className={`w-2 h-2 rounded-full ${currentStep === 'quantity' ? 'bg-blue-400' : 'bg-white/30'}`}></div>
            <div className={`w-2 h-2 rounded-full ${page === 'checkout' ? 'bg-green-400' : 'bg-white/30'}`}></div>
          </div>
        </div>

        {/* Voice Commands Help */}
        <div className="fixed bottom-6 left-6 bg-black/30 backdrop-blur-lg rounded-2xl p-4 border border-white/20 max-w-xs">
          <h4 className="text-white font-medium mb-2">💡 Voice Commands</h4>
          <div className="text-white/60 text-xs space-y-1">
            <div>• Say numbers clearly: "one", "two", "three"</div>
            <div>• Hindi numbers: "ek", "do", "teen"</div>
            <div>• Confirm with "yes" or "हां"</div>
            <div>• Use both Hindi and English</div>
            <div>• Click mic button to start/retry</div>
          </div>
        </div>

        {/* Debug Panel (can be removed in production) */}
        {/* {process.env.NODE_ENV === 'development' && (
          <div className="fixed top-6 left-6 bg-black/30 backdrop-blur-lg rounded-xl p-4 border border-white/20 max-w-xs">
            <h4 className="text-white font-medium mb-2">🔧 Debug Info</h4>
            <div className="text-white/60 text-xs space-y-1">
              <div>Step: {currentStep}</div>
              <div>Language: {language || 'Not set'}</div>
              <div>Product ID: {productId || 'Not set'}</div>
              <div>Quantity: {quantity || 'Not set'}</div>
              <div>Price: ₹{price}</div>
              <div>Listening: {isListening ? 'Yes' : 'No'}</div>
              <div>Processing: {isProcessing ? 'Yes' : 'No'}</div>
              <div>Speaking: {isSpeaking ? 'Yes' : 'No'}</div>
            </div>
          </div>
        )} */}
      </div>
    </div>
  );
}

export default VoiceShoppingApp;