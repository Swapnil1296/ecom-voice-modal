import React from 'react';
import Receipt from './components/Reciept';

const products = {
  "1001": { name: "Laptop", price: 50000 },
  "1002": { name: "Smartphone", price: 20000 },
  "1003": { name: "Headphones", price: 2000 },
};

const devanagariMap = {
  '०': '0', '१': '1', '२': '2', '३': '3', '४': '4',
  '५': '5', '६': '6', '७': '7', '८': '8', '९': '9'
};

const corrections = {
  'for': '4', 'fore': '4', 'four': '4',
  'to': '2', 'too': '2', 'two': '2',
  'tree': '3', 'three': '3',
  'won': '1', 'one': '1',
  'ate': '8', 'eight': '8',
  'nine': '9', 'nein': '9'
};

// Enhanced fuzzy matching with Levenshtein distance
function levenshteinDistance(str1, str2) {
  const matrix = Array(str2.length + 1).fill(null).map(() => Array(str1.length + 1).fill(null));
  
  for (let i = 0; i <= str1.length; i++) matrix[0][i] = i;
  for (let j = 0; j <= str2.length; j++) matrix[j][0] = j;
  
  for (let j = 1; j <= str2.length; j++) {
    for (let i = 1; i <= str1.length; i++) {
      const indicator = str1[i - 1] === str2[j - 1] ? 0 : 1;
      matrix[j][i] = Math.min(
        matrix[j][i - 1] + 1,
        matrix[j - 1][i] + 1,
        matrix[j - 1][i - 1] + indicator
      );
    }
  }
  
  return matrix[str2.length][str1.length];
}

function normalizeInputWithoutCorrections(input) {
  if (!input) return '';
  
  let normalized = input.toString().toLowerCase();
  
  // Replace Devanagari digits
  normalized = normalized.replace(/[०-९]/g, char => devanagariMap[char] || char);
  
  // Remove non-alphanumeric but keep spaces for word boundaries
  normalized = normalized.replace(/[^a-z0-9\s]/g, '');
  
  return normalized.trim();
}

function fuzzyMatch(input, target, threshold = 0.7) {
  const cleanTarget = normalizeInputWithoutCorrections(target);
  
  let normalizedInput = input.toString().toLowerCase();
  
  // Replace Devanagari digits in input
  normalizedInput = normalizedInput.replace(/[०-९]/g, char => devanagariMap[char] || char);
  
  // Handle common speech recognition errors only on input
  Object.keys(corrections).forEach(key => {
    const regex = new RegExp(`\\b${key}\\b`, 'gi');
    normalizedInput = normalizedInput.replace(regex, corrections[key]);
  });
  
  // Remove non-alphanumeric but keep spaces
  normalizedInput = normalizedInput.replace(/[^a-z0-9\s]/g, '');
  
  const cleanInput = normalizedInput.trim();
  
  // Exact match
  if (cleanInput === cleanTarget) return true;
  
  // Substring match
  if (cleanInput.includes(cleanTarget) || cleanTarget.includes(cleanInput)) return true;
  
  // Levenshtein distance match
  const distance = levenshteinDistance(cleanInput, cleanTarget);
  const maxLength = Math.max(cleanInput.length, cleanTarget.length);
  const similarity = maxLength > 0 ? 1 - (distance / maxLength) : 0;
  
  return similarity >= threshold;
}

// Enhanced normalize input (updated to use globals and without internal definitions)
function normalizeInput(input) {
  if (!input) return '';
  
  let normalized = input.toString().toLowerCase();
  
  // Replace Devanagari digits
  normalized = normalized.replace(/[०-९]/g, char => devanagariMap[char] || char);
  
  // Handle common speech recognition errors
  Object.keys(corrections).forEach(key => {
    const regex = new RegExp(`\\b${key}\\b`, 'g');
    normalized = normalized.replace(regex, corrections[key]);
  });
  
  // Remove non-alphanumeric but keep spaces for word boundaries
  normalized = normalized.replace(/[^a-z0-9\s]/g, '');
  
  return normalized.trim();
}

// Enhanced number word mapping with more Hindi variants and pronunciations
const numberWords = {
  // English numbers
  'zero': 0, 'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5,
  'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10,
  'eleven': 11, 'twelve': 12, 'thirteen': 13, 'fourteen': 14, 'fifteen': 15,
  'sixteen': 16, 'seventeen': 17, 'eighteen': 18, 'nineteen': 19, 'twenty': 20,
  
  // Common speech recognition errors
  'won': 1, 'to': 2, 'too': 2, 'tree': 3, 'for': 4, 'fore': 4, 'ate': 8,
  'nein': 9, 'tin': 10, 'eleven': 11, 'twelve': 12,
  
  // Hindi numbers (Devanagari)
  'शून्य': 0, 'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पांच': 5, 'पाँच': 5,
  'छह': 6, 'छ': 6, 'सात': 7, 'आठ': 8, 'नौ': 9, 'दस': 10,
  'ग्यारह': 11, 'बारह': 12, 'तेरह': 13, 'चौदह': 14, 'पंद्रह': 15,
  'सोलह': 16, 'सत्रह': 17, 'अठारह': 18, 'उन्नीस': 19, 'बीस': 20,
  
  // Hindi numbers (Roman transliteration) - how speech recognition might hear them
  'shunya': 0, 'ek': 1, 'do': 2, 'teen': 3, 'char': 4, 'panch': 5, 'paanch': 5,
  'chah': 6, 'cheh': 6, 'saat': 7, 'aath': 8, 'nao': 9, 'das': 10,
  'gyarah': 11, 'barah': 12, 'terah': 13, 'chaudah': 14, 'pandrah': 15,
  'solah': 16, 'satrah': 17, 'atharah': 18, 'unnis': 19, 'bees': 20,
  
  // More variations that speech recognition might produce
  'ik': 1, 'aik': 1, 'aek': 1,
  'tin': 3, 'tien': 3,
  'chaar': 4, 'chaar': 4,
  'punch': 5, 'paaanch': 5,
  'che': 6, 'chhe': 6,
  'sat': 7, 'saath': 7,
  'aat': 8, 'aaath': 8,
  'no': 9, 'nau': 9,
  'dis': 10, 'des': 10
};

// Enhanced number parsing with better Hindi support
function parseNumber(transcript, lang) {
  if (!transcript) return null;
  
  const cleanTranscript = transcript.toLowerCase().trim();
  console.log('Parsing transcript:', cleanTranscript, 'Language:', lang);
  
  // Try direct number extraction first
  const directMatch = cleanTranscript.match(/\d+/);
  if (directMatch) {
    const num = parseInt(directMatch[0]);
    if (num > 0 && num <= 100) {
      console.log('Found direct number:', num);
      return num;
    }
  }
  
  // Enhanced word-to-number conversion
  const words = cleanTranscript.split(/\s+/);
  console.log('Split words:', words);
  
  for (const word of words) {
    // Direct match
    if (numberWords[word] !== undefined) {
      console.log('Direct word match:', word, '=', numberWords[word]);
      return numberWords[word];
    }
    
    // Try removing common suffixes/prefixes that speech recognition might add
    const cleanWord = word.replace(/^(the|a|an|)|h$/g, '');
    if (numberWords[cleanWord] !== undefined) {
      console.log('Cleaned word match:', cleanWord, '=', numberWords[cleanWord]);
      return numberWords[cleanWord];
    }
  }
  
  // Enhanced fuzzy matching for Hindi numbers
  for (const [wordNum, value] of Object.entries(numberWords)) {
    if (value <= 20) { // Only match reasonable quantities
      // Check if any word in transcript fuzzy matches this number word
      for (const word of words) {
        if (word.length >= 2 && fuzzyMatch(word, wordNum, 0.6)) {
          console.log('Fuzzy match:', word, '~', wordNum, '=', value);
          return value;
        }
      }
      
      // Check entire transcript for fuzzy match
      if (fuzzyMatch(cleanTranscript, wordNum, 0.7)) {
        console.log('Full transcript fuzzy match:', cleanTranscript, '~', wordNum, '=', value);
        return value;
      }
    }
  }
  
  // Try to parse as concatenated number words
  let result = '';
  words.forEach(word => {
    const cleaned = word.replace(/[^a-z0-9]/g, '');
    if (numberWords[cleaned] !== undefined) {
      result += numberWords[cleaned];
    } else if (/^\d+$/.test(cleaned)) {
      result += cleaned;
    }
  });
  
  if (result) {
    const parsed = parseInt(result);
    if (parsed > 0 && parsed <= 100) {
      console.log('Concatenated result:', parsed);
      return parsed;
    }
  }
  
  console.log('No number found in:', cleanTranscript);
  return null;
}

function VoiceShoppingApp() {
  const [page, setPage] = React.useState('product');
  const [language, setLanguage] = React.useState(null);
  const [name, setName] = React.useState('');
  const [productId, setProductId] = React.useState('');
  const [quantity, setQuantity] = React.useState('');
  const [price, setPrice] = React.useState(0);
  const [address, setAddress] = React.useState({
    name: '', street: '', city: '', state: '', pincode: '', phone: ''
  });
  const [paymentMethod, setPaymentMethod] = React.useState('');
  const [whatsappNumber, setWhatsappNumber] = React.useState('');
  const [isListening, setIsListening] = React.useState(false);
  const [showPaymentForm, setShowPaymentForm] = React.useState(false);
  const [showWhatsappPopup, setShowWhatsappPopup] = React.useState(false);
  const [currentQuestion, setCurrentQuestion] = React.useState('');
  const [currentStep, setCurrentStep] = React.useState('language');
  const [addressFieldIndex, setAddressFieldIndex] = React.useState(0);
  const [isProcessing, setIsProcessing] = React.useState(false);
  const [waveAnimation, setWaveAnimation] = React.useState(false);

  // Web Speech API setup
  // const recognition = React.useMemo(() => {
  //   if (!window.SpeechRecognition && !window.webkitSpeechRecognition) {
  //     return null;
  //   }
  //   const rec = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
  //   rec.continuous = false;
  //   rec.interimResults = false;
  //   rec.maxAlternatives = 1;
  //   return rec;
  // }, []);

  const recognitionSupported = React.useMemo(() => {
  return ('webkitSpeechRecognition' in window) || ('SpeechRecognition' in window);
  }, []);
  // 2. Add a ref to track recognition state
const recognitionRef = React.useRef(null);
const isRecognitionActive = React.useRef(false);
  
React.useEffect(() => {
  return () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
        recognitionRef.current.stop();
      } catch (e) {
        console.log('Cleanup error:', e);
      }
    }
  };
}, []);
  
  // Speak function with promise and visual feedback
const speak = (text, lang) => {
  return new Promise((resolve) => {
    console.log('🗣️ Speaking:', text);
    
    if (!window.speechSynthesis) {
      console.log('Speech synthesis not available');
      resolve();
      return;
    }
    
    // Cancel any ongoing speech
    window.speechSynthesis.cancel();
    
    // Wait for cancellation
    setTimeout(() => {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang === 'Hindi' ? 'hi-IN' : 'en-IN';
      utterance.rate = 1;
      utterance.pitch = 1;
      utterance.volume = 1;
      
      setWaveAnimation(true);
      setCurrentQuestion(text);
      
      let hasEnded = false;
      
      const cleanup = () => {
        if (!hasEnded) {
          hasEnded = true;
          setWaveAnimation(false);
          console.log('✅ Speech synthesis completed');
          resolve();
        }
      };
      
      utterance.onend = cleanup;
      utterance.onerror = (error) => {
        console.error('Speech synthesis error:', error);
        cleanup();
      };
      
      // Fallback timeout
      setTimeout(cleanup, text.length * 100 + 3000);
      
      window.speechSynthesis.speak(utterance);
    }, 200);
  });
};

  // FIXED: Improved speech recognition with better error handling and cleanup
const startListening = (lang, callback, retryCount = 0) => {
  console.log('=== NEW START LISTENING ===');
  console.log('Recognition supported:', recognitionSupported);
  console.log('Current step:', currentStep);
  console.log('Is recognition active:', isRecognitionActive.current);
  
  if (!recognitionSupported) {
    alert('Speech recognition not supported');
    return;
  }

  // If recognition is already active, stop it first
  if (isRecognitionActive.current && recognitionRef.current) {
    console.log('Stopping existing recognition...');
    try {
      recognitionRef.current.abort();
      recognitionRef.current.stop();
    } catch (e) {
      console.log('Error stopping existing recognition:', e);
    }
    isRecognitionActive.current = false;
    recognitionRef.current = null;
  }

  // Wait for any existing recognition to fully stop
  setTimeout(() => {
    console.log('Creating new recognition instance...');
    
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const newRecognition = new SpeechRecognition();
    
    // Store in ref
    recognitionRef.current = newRecognition;
    
    // Configure
    newRecognition.lang = lang === 'Hindi' ? 'hi-IN' : 'en-US';
    newRecognition.continuous = false;
    newRecognition.interimResults = false;
    newRecognition.maxAlternatives = 1;
    
    console.log('Recognition configured');
    
    let hasReceivedResult = false;
    
    newRecognition.onstart = () => {
      console.log('🟢 Recognition started successfully');
      isRecognitionActive.current = true;
      setIsListening(true);
    };
    
    newRecognition.onresult = (event) => {
      console.log('🎉 RECOGNITION RESULT RECEIVED!');
      
      if (hasReceivedResult) {
        console.log('Duplicate result, ignoring');
        return;
      }
      hasReceivedResult = true;
      
      const transcript = event.results[0][0].transcript;
      const confidence = event.results[0][0].confidence;
      
      console.log('📝 Transcript:', transcript);
      console.log('🎯 Confidence:', confidence);
      
      // Update states
      setIsListening(false);
      setIsProcessing(true);
      isRecognitionActive.current = false;
      
      // Stop recognition
      try {
        newRecognition.stop();
      } catch (e) {
        console.log('Error stopping after result:', e);
      }
      
      // Clear ref
      recognitionRef.current = null;
      
      // Process result with delay
      setTimeout(() => {
        setIsProcessing(false);
        callback(transcript.trim());
      }, 200);
    };
    
    newRecognition.onerror = (error) => {
      console.log('🔴 Recognition error:', error.error);
      console.log('Error details:', error);
      
      setIsListening(false);
      setIsProcessing(false);
      isRecognitionActive.current = false;
      recognitionRef.current = null;
      
      if (error.error === 'not-allowed') {
        alert('Microphone access denied. Please allow microphone access in your browser settings.');
        return;
      }
      
      if (error.error === 'no-speech') {
        console.log('No speech detected');
        if (retryCount < 1) {
          const retryMsg = lang === 'Hindi' 
            ? 'कुछ नहीं सुना गया। कृपया फिर से बोलें।' 
            : 'I didn\'t hear anything. Please speak again.';
          
          speak(retryMsg, lang).then(() => {
            setTimeout(() => startListening(lang, callback, retryCount + 1), 1500);
          });
        } else {
          speak(lang === 'Hindi' ? 'कृपया दोबारा कोशिश करें।' : 'Please try again.', lang);
        }
        return;
      }
      
      // For other errors, retry once
      if (retryCount === 0) {
        console.log('Retrying due to error...');
        setTimeout(() => startListening(lang, callback, retryCount + 1), 1500);
      }
    };
    
    newRecognition.onend = () => {
      console.log('🔵 Recognition ended');
      setIsListening(false);
      isRecognitionActive.current = false;
      
      // Clear ref if it's still pointing to this instance
      if (recognitionRef.current === newRecognition) {
        recognitionRef.current = null;
      }
    };
    
    // Start recognition with error handling
    try {
      console.log('🚀 Starting recognition...');
      newRecognition.start();
      console.log('✅ Recognition start called successfully');
    } catch (err) {
      console.error('❌ Exception starting recognition:', err);
      setIsListening(false);
      setIsProcessing(false);
      isRecognitionActive.current = false;
      recognitionRef.current = null;
    }
  }, 500); // Increased delay for cleanup
};


  // Calculate price whenever productId or quantity changes
  React.useEffect(() => {
    if (productId && quantity && products[productId]) {
      const product = products[productId];
      const qty = parseInt(quantity);
      if (product && product.price && !isNaN(qty) && qty > 0) {
        const calculatedPrice = product.price * qty;
        setPrice(calculatedPrice);
        console.log('Price calculated:', calculatedPrice, 'for product:', product.name, 'qty:', qty);
      } else {
        setPrice(0);
      }
    } else {
      setPrice(0);
    }
  }, [productId, quantity]);

  const selectLanguage = () => {
    setCurrentStep('language');
    speak('What language do you prefer? Hindi or English?', 'English')
      .then(() => {
        startListening('English', (transcript) => {
          const lowerTranscript = transcript.toLowerCase();
          const lang = lowerTranscript.includes('hindi') || lowerTranscript.includes('हिंदी') || 
                      fuzzyMatch(lowerTranscript, 'hindi', 0.6) ? 'Hindi' : 'English';
          setLanguage(lang);
          const greeting = lang === 'Hindi' ? 'नमस्ते, हमारे स्टोर में आपका स्वागत है!' : 'Hello, welcome to our store!';
          speak(greeting, lang).then(() => {
            setTimeout(() => askForName(lang), 500);
          });
        });
      });
  };

  const askForName = (lang) => {
    setCurrentStep('name');
    const prompt = lang === 'Hindi' ? 'आपका नाम क्या है?' : 'What is your name?';
    speak(prompt, lang).then(() => {
      startListening(lang, (transcript) => {
        setName(transcript);
        const welcomeMsg = lang === 'Hindi' 
          ? `धन्यवाद ${transcript}!` 
          : `Thank you ${transcript}!`;
        speak(welcomeMsg, lang).then(() => {
          setTimeout(() => askForProductId(lang), 500);
        });
      });
    });
  };

  const askForProductId = (lang) => {
    setCurrentStep('productId');
    const prompt = lang === 'Hindi' ? 'कृपया प्रोडक्ट आईडी बताएं।' : 'Please provide the product ID.?';
    speak(prompt, lang).then(() => {
      startListening(lang, (transcript) => {
        console.log('Processing product ID:', transcript);
        const parsedId = parseNumber(transcript, lang)?.toString();
        console.log('Parsed ID:', parsedId);
        
        // Check for exact match first
        const exactMatch = Object.keys(products).find(id => transcript.includes(id));
        if (exactMatch) {
          console.log('Exact match found:', exactMatch);
          setProductId(exactMatch);
          setTimeout(() => askForQuantity(lang), 500);
          return;
        }
        
        // Check parsed number
        const fullId = parsedId ? `100${parsedId}` : null;
        if (fullId && products[fullId]) {
          console.log('Parsed ID match:', fullId);
          setProductId(fullId);
          setTimeout(() => askForQuantity(lang), 500);
          return;
        }
        
        // Fallback to fuzzy matching
        const product = Object.keys(products).find(id => 
          fuzzyMatch(transcript, id, 0.8) || parsedId === id
        );
        
        if (product && products[product]) {
          console.log('Fuzzy match found:', product);
          setProductId(product);
          setTimeout(() => askForQuantity(lang), 500);
        } else {
          console.log('No product found, retrying...');
          const error = lang === 'Hindi' 
            ? 'कृपया सही प्रोडक्ट आईडी बताएं। 1001, 1002, या 1003?' 
            : 'Please provide correct product ID. 1001, 1002, or 1003?';
          speak(error, lang).then(() => {
            setTimeout(() => askForProductId(lang), 500);
          });
        }
      });
    });
  };


const askForQuantity = (lang, attempt = 0) => {
  console.log('=== ASK FOR QUANTITY ===', { lang, attempt, currentStep, productId });
  
  setCurrentStep('quantity');
  
  let prompt;
  if (attempt === 0) {
    prompt = lang === 'Hindi' 
      ? 'आप कितनी मात्रा चाहते हैं? कृपया संख्या में बताएं।' 
      : 'What quantity do you want? Please say the number clearly.';
  } else if (attempt === 1) {
    prompt = lang === 'Hindi' 
      ? 'कृपया मात्रा बताएं। जैसे एक, दो, तीन।' 
      : 'Please tell the quantity. Like one, two, three.';
  } else {
    prompt = lang === 'Hindi' 
      ? 'कृपया 1 से 5 के बीच संख्या बोलें।' 
      : 'Please say a number between 1 to 5.';
  }
  
  console.log('Speaking prompt:', prompt);
  
  speak(prompt, lang).then(() => {
    console.log('✅ Speech completed, now listening...');
    
    // Extra safety: wait for speech synthesis to be completely done
    const waitAndListen = () => {
      if (window.speechSynthesis.speaking) {
        console.log('Speech still active, waiting more...');
        setTimeout(waitAndListen, 300);
        return;
      }
      
      console.log('🎙️ Starting listening for quantity...');
      console.log('Current productId:', productId);
      
      startListening(lang, (transcript) => {
        console.log('🎉 QUANTITY TRANSCRIPT RECEIVED:', transcript);
        
        // Process the quantity
        let detectedQuantity = null;
        
        // Strategy 1: Parse number
        detectedQuantity = parseNumber(transcript, lang);
        console.log('ParseNumber result:', detectedQuantity);
        
        // Strategy 2: Direct number extraction
        if (!detectedQuantity) {
          const numbers = transcript.match(/\d+/g);
          if (numbers) {
            const num = parseInt(numbers[0]);
            if (num >= 1 && num <= 50) {
              detectedQuantity = num;
              console.log('Extracted number:', detectedQuantity);
            }
          }
        }
        
        // Strategy 3: Simple word matching
        if (!detectedQuantity) {
          const lowerTranscript = transcript.toLowerCase();
          if (lowerTranscript.includes('one') || lowerTranscript.includes('ek')) detectedQuantity = 1;
          else if (lowerTranscript.includes('two') || lowerTranscript.includes('do')) detectedQuantity = 2;
          else if (lowerTranscript.includes('three') || lowerTranscript.includes('teen')) detectedQuantity = 3;
          else if (lowerTranscript.includes('four') || lowerTranscript.includes('char')) detectedQuantity = 4;
          else if (lowerTranscript.includes('five') || lowerTranscript.includes('panch')) detectedQuantity = 5;
          
          if (detectedQuantity) {
            console.log('Word matching result:', detectedQuantity);
          }
        }
        
        console.log('Final detected quantity:', detectedQuantity);
        
        if (detectedQuantity && detectedQuantity > 0 && detectedQuantity <= 50) {
          console.log('✅ Valid quantity:', detectedQuantity);
          setQuantity(detectedQuantity.toString());
          
          // Wait for state update and then calculate price and confirm
          setTimeout(() => {
            // Check productId in the callback, not before listening
            if (!productId || !products[productId]) {
              console.error('❌ Missing productId or invalid product at confirmation time');
              console.log('ProductId:', productId);
              console.log('Available products:', Object.keys(products));
              
              // Retry from product selection if needed
              const error = lang === 'Hindi' 
                ? 'प्रोडक्ट की जानकारी नहीं मिली। कृपया दोबारा प्रोडक्ट आईडी बताएं।' 
                : 'Product information not found. Please provide product ID again.';
              speak(error, lang).then(() => {
                setTimeout(() => askForProductId(lang), 500);
              });
              return;
            }
            
            const product = products[productId];
            const totalPrice = product.price * detectedQuantity;

            const confirmation = lang === 'Hindi'
              ? `${detectedQuantity} ${product.name}, कुल कीमत ${totalPrice} रुपये। क्या आप खरीदना चाहते हैं?`
              : `${detectedQuantity} ${product.name}, total price ${totalPrice} rupees. Do you want to buy this?`;
            
            speak(confirmation, lang).then(() => {
              setTimeout(() => {
                startListening(lang, (confirmTranscript) => {
                  const lower = confirmTranscript.toLowerCase();
                  const isYes = lower.includes('yes') || lower.includes('हां') || 
                               lower.includes('buy') || lower.includes('ok');
                  
                  if (isYes) {
                    setPage('checkout');
                    setTimeout(() => readOrderSummary(lang), 500);
                  } else {
                    askForQuantity(lang, 0);
                  }
                });
              }, 1000);
            });
          }, 200); // Wait for state update
          
        } else {
          console.log('❌ Invalid quantity, attempt:', attempt);
          
          if (attempt < 2) {
            setTimeout(() => askForQuantity(lang, attempt + 1), 1000);
          } else {
            // Final fallback - ask for simple numbers
            const simple = lang === 'Hindi' 
              ? 'कृपया केवल 1, 2, 3, 4, या 5 बोलें।' 
              : 'Please just say 1, 2, 3, 4, or 5.';
            
            speak(simple, lang).then(() => {
              setTimeout(() => {
                startListening(lang, (simpleTranscript) => {
                  const num = parseInt(simpleTranscript.replace(/\D/g, '').charAt(0));
                  if (num >= 1 && num <= 5) {
                    setQuantity(num.toString());
                    const msg = lang === 'Hindi' ? `${num} सेट किया गया।` : `${num} set.`;
                    speak(msg, lang);
                  } else {
                    speak('Please try again.', lang);
                  }
                });
              }, 1000);
            });
          }
        }
      });
    };
    
    // Start waiting and listening
    setTimeout(waitAndListen, 800);
  });
};
  
  console.log("data", {productId, products, quantity, price, address, paymentMethod,name});

  // NEW: Separate function for purchase confirmation
  const askForPurchaseConfirmation = (lang, qty, totalPrice) => {
    setCurrentStep('purchaseConfirm');
    const product = products[productId];
    const summary = lang === 'Hindi'
      ? `आपने ${product.name} चुना है, मात्रा ${qty}, कुल कीमत ${totalPrice} रुपये। क्या आप अभी खरीदना चाहते हैं?`
      : `You have selected ${product.name}, quantity ${qty}, total price ${totalPrice}. Do you want to buy now?`;
    
    speak(summary, lang).then(() => {
      startListening(lang, (transcript) => {
        const lower = transcript.toLowerCase();
        const isYes = lower.includes('yes') || lower.includes('हां') || 
                     lower.includes('ha') || lower.includes('okay') || 
                     lower.includes('ok') || fuzzyMatch(lower, 'yes', 0.6);
        if (isYes) {
          setPage('checkout');
          setTimeout(() => readOrderSummary(lang), 300);
        } else {
          askForQuantity(lang);
        }
      });
    });
  };

  // FIXED: Enhanced validation in readOrderSummary with better error handling
  const readOrderSummary = (lang) => {
    setCurrentStep('orderSummary');
    
    console.log('Validating order:', { productId, quantity, price });
    
    // Wait for state to be properly set
    setTimeout(() => {
      // Enhanced validation - check all required fields properly
      if (!productId || !products[productId]) {
        console.log('Product validation failed:', { productId, product: products[productId] });
        const error = lang === 'Hindi' ? 'प्रोडक्ट की जानकारी नहीं मिली।' : 'Product information not found.';
        speak(error, lang);
        return;
      }
      
      const qty = parseInt(quantity);
      if (!quantity || quantity === '' || isNaN(qty) || qty <= 0) {
        console.log('Quantity validation failed:', { quantity, qty });
        const error = lang === 'Hindi' ? 'मात्रा की जानकारी नहीं मिली।' : 'Quantity information not found.';
        speak(error, lang);
        return;
      }
      
      const product = products[productId];
      console.log('Using product:', product, 'qty:', qty);
      
      // Calculate price if not already calculated
      let totalPrice = price;
      if (!totalPrice || totalPrice === 0) {
        totalPrice = product.price * qty;
        setPrice(totalPrice);
        console.log('Recalculated price:', totalPrice);
      }
      
      const summary = lang === 'Hindi'
        ? `आपने ${product.name} चुना है, मात्रा ${qty}, कुल कीमत ${totalPrice} रुपये। क्या आप चेकआउट करना चाहते हैं?`
        : `You have selected ${product.name}, quantity ${qty}, total price ${totalPrice}. Do you want to checkout?`;
      
      speak(summary, lang).then(() => {
        startListening(lang, (transcript) => {
          const lower = transcript.toLowerCase();
          const isYes = lower.includes('yes') || lower.includes('हां') || 
                       lower.includes('ha') || lower.includes('okay') || 
                       lower.includes('ok') || fuzzyMatch(lower, 'yes', 0.6);
          if (isYes) {
            askForAddress(lang);
          } else {
            readOrderSummary(lang);
          }
        });
      });
    }, 100);
  };

 const askForAddress = (lang) => {
  setCurrentStep('address');
  const fields = ['name', 'street', 'city', 'state', 'pincode', 'phone'];
  const prompts = lang === 'Hindi'
    ? ['पूरा नाम बताएं', 'गली का पूरा पता बताएं', 'शहर का नाम', 'राज्य का नाम', 'पिन कोड बताएं', 'फोन नंबर बताएं']
    : ['Tell me your full name', 'Provide your street address', 'Which city?', 'Which state?', 'What is your pin code?', 'Your phone number?'];

  const collectField = (index = 0) => {
    if (index < fields.length) {
      setAddressFieldIndex(index);
      speak(prompts[index], lang).then(() => {

        const listenForField = () => {
          startListening(lang, (transcript) => {
            // If it's the phone field, validate for 10 digits
            if (fields[index] === 'phone') {
              const digits = transcript.replace(/\D/g, "");
              if (digits.length === 10) {
                setAddress(prev => ({ ...prev, [fields[index]]: digits }));
                setTimeout(() => collectField(index + 1), 500);
              } else {
                speak(
                  lang === 'Hindi' 
                    ? 'कृपया सही 10 अंकों का फोन नंबर बताएं' 
                    : 'Please provide a valid 10-digit phone number',
                  lang
                ).then(() => listenForField());
              }
            } else {
              // Non-phone fields skip validation
              setAddress(prev => ({ ...prev, [fields[index]]: transcript }));
              setTimeout(() => collectField(index + 1), 500);
            }
          });
        };

        listenForField();
      });
    } else {
      askForPaymentMethod(lang);
    }
  };

  collectField();
};


  const askForPaymentMethod = (lang) => {
    setCurrentStep('payment');
    const prompt = lang === 'Hindi' 
      ? 'क्या आप ऑनलाइन भुगतान करना चाहते हैं या कैश ऑन डिलीवरी?' 
      : 'Do you want to pay online or cash on delivery?';
    speak(prompt, lang).then(() => {
      startListening(lang, (transcript) => {
        const lower = transcript.toLowerCase();
        if (lower.includes('online') || lower.includes('ऑनलाइन')) {
          setPaymentMethod('Online');
          setShowPaymentForm(true);
          confirmOrder(lang);
        } else {
          setPaymentMethod('COD');
          confirmOrder(lang);
        }
      });
    });
  };

  const confirmOrder = (lang) => {
    setCurrentStep('confirm');
    const summary = lang === 'Hindi'
      ? `आपका पता: ${address.name}, ${address.street}, ${address.city}, ${address.state}, ${address.pincode}, ${address.phone}। भुगतान: ${paymentMethod}। क्या आप पुष्टि करते हैं?`
      : `Your address: ${address.name}, ${address.street}, ${address.city}, ${address.state}, ${address.pincode}, ${address.phone}. Payment: ${paymentMethod}. Do you confirm?`;
    speak(summary, lang).then(() => {
      startListening(lang, (transcript) => {
        const lower = transcript.toLowerCase();
        if (lower.includes('yes') || lower.includes('हां')) {
          askForReceipt(lang);
        } else {
          askForPaymentMethod(lang);
        }
      });
    });
  };

  const askForReceipt = (lang) => {
    setCurrentStep('receipt');
    const prompt = lang === 'Hindi' ? 'क्या आप रसीद जनरेट करना चाहते हैं?' : 'Do you want to generate a receipt?';
    speak(prompt, lang).then(() => {
      startListening(lang, (transcript) => {
        const lower = transcript.toLowerCase();
        if (lower.includes('yes') || lower.includes('हां')) {
          generateReceipt();
          askForWhatsapp(lang);
        } else {
          speak(lang === 'Hindi' ? 'धन्यवाद!' : 'Thank you!', lang);
        }
      });
    });
  };

 const askForWhatsapp = (lang) => {
  setCurrentStep('whatsapp');
  const prompt = lang === 'Hindi' ? 'क्या आप रसीद व्हाट्सएप पर चाहते हैं?' : 'Do you want this receipt on WhatsApp?';
  
  speak(prompt, lang).then(() => {
    startListening(lang, (transcript) => {
      const lower = transcript.toLowerCase();
      if (lower.includes('yes') || lower.includes('हां')) {
        setShowWhatsappPopup(true);
        const numPrompt = lang === 'Hindi' ? 'कृपया व्हाट्सएप नंबर बताएं।' : 'Please provide your WhatsApp number.';
        
        speak(numPrompt, lang).then(() => {
          // Keep listening until we get a valid 10-digit number
          const listenForNumber = () => {
            startListening(lang, (number) => {
              const digits = number.replace(/\D/g, ""); // strip non-digits
              if (digits.length === 10) {
                setWhatsappNumber(digits);
                speak(
                  lang === 'Hindi' ? 'रसीद व्हाट्सएप पर भेज दी गई है।' : 'Receipt sent to WhatsApp.', 
                  lang
                );
                setShowWhatsappPopup(false);
              } else {
                speak(
                  lang === 'Hindi' ? 'कृपया सही 10 अंकों का नंबर बताएं।' : 'Please provide a valid 10-digit number.', 
                  lang
                ).then(() => listenForNumber());
              }
            });
          };
          
          listenForNumber();
        });
      } else {
        speak(lang === 'Hindi' ? 'रसीद डाउनलोड के लिए उपलब्ध है।' : 'Receipt available for download.', lang);
      }
    });
  });
};


  const generateReceipt = () => {
    if (!productId || !products[productId]) {
      console.error('Cannot generate receipt: invalid product');
      return;
    }
    
    const product = products[productId];
    const receiptData = {
      name,
      product: product.name,
      quantity,
      price,
      address: `${address.name}, ${address.street}, ${address.city}, ${address.state}, ${address.pincode}`,
      phone: address.phone,
      payment: paymentMethod
    };
    console.log('Receipt generated:', receiptData);
  };

  // Continue from current step on retry
  const retryCurrentStep = () => {
    console.log('Retrying current step:', currentStep);
    
    if (!language) {
      selectLanguage();
      return;
    }

    switch (currentStep) {
      case 'name':
        askForName(language);
        break;
      case 'productId':
        askForProductId(language);
        break;
      case 'quantity':
        askForQuantity(language);
        break;
      case 'purchaseConfirm':
        if (productId && quantity) {
          const totalPrice = products[productId].price * parseInt(quantity);
          askForPurchaseConfirmation(language, parseInt(quantity), totalPrice);
        }
        break;
      case 'orderSummary':
        readOrderSummary(language);
        break;
      case 'address':
        askForAddress(language);
        break;
      case 'payment':
        askForPaymentMethod(language);
        break;
      case 'confirm':
        confirmOrder(language);
        break;
      case 'receipt':
        askForReceipt(language);
        break;
      case 'whatsapp':
        askForWhatsapp(language);
        break;
      default:
        selectLanguage();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 relative overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0 opacity-20">
        <div className="absolute top-10 left-10 w-72 h-72 bg-purple-500 rounded-full mix-blend-multiply filter blur-xl animate-pulse"></div>
        <div className="absolute top-10 right-10 w-72 h-72 bg-yellow-500 rounded-full mix-blend-multiply filter blur-xl animate-pulse animation-delay-2000"></div>
        <div className="absolute -bottom-8 left-20 w-72 h-72 bg-pink-500 rounded-full mix-blend-multiply filter blur-xl animate-pulse animation-delay-4000"></div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 flex flex-col items-center p-6 min-h-screen">
        {/* Voice Activation Button */}
        <button
          onClick={retryCurrentStep}
          className={`fixed top-6 right-6 p-4 rounded-full text-white shadow-2xl transform transition-all duration-300 hover:scale-110 ${
            isListening 
              ? 'bg-gradient-to-r from-red-500 to-pink-500 animate-pulse scale-110' 
              : 'bg-gradient-to-r from-blue-500 to-purple-600 hover:from-purple-600 hover:to-blue-500'
          } z-20`}
          disabled={isProcessing}
        >
          <div className="text-3xl hover:cursor-pointer">
            {isListening ? '🔴' : '🎙️'}
          </div>
          {isListening && (
            <div className="absolute inset-0 rounded-full border-4 border-white animate-ping"></div>
          )}
        </button>

        {/* Status Display */}
        <div className="w-full max-w-4xl text-center mb-8">
          <div className="bg-black/30 backdrop-blur-lg rounded-2xl p-6 border border-white/20 shadow-2xl">
            <div className="flex items-center justify-center space-x-4 mb-4">
              <div className={`w-3 h-3 rounded-full ${isListening ? 'bg-red-400 animate-pulse' : isProcessing ? 'bg-yellow-400 animate-spin' : 'bg-green-400'}`}></div>
              <span className="text-white/80 text-sm font-medium">
                {isListening ? 'Listening...' : isProcessing ? 'Processing...' : 'Ready'}
              </span>
            </div>
            
            {/* Wave Animation for Speech */}
            {waveAnimation && (
              <div className="flex justify-center items-center space-x-1 mb-4">
                {[...Array(5)].map((_, i) => (
                  <div
                    key={i}
                    className="w-1 bg-blue-400 rounded-full animate-pulse"
                    style={{
                      height: '20px',
                      animationDelay: `${i * 0.1}s`,
                      animationDuration: '0.5s'
                    }}
                  ></div>
                ))}
              </div>
            )}
            
            <h2 className="text-xl md:text-2xl font-light text-white leading-relaxed">
              {currentQuestion || 'Welcome to AI Shopping Assistant'}
            </h2>
            
            {language && (
              <div className="mt-2 inline-block px-3 py-1 bg-white/10 rounded-full text-sm text-white/70">
                🌐 {language}
              </div>
            )}
          </div>
        </div>

        {/* Debug Panel - Shows current state */}
        {/* <div className="w-full max-w-md mb-4">
          <div className="bg-black/20 backdrop-blur-sm rounded-xl p-4 border border-white/10 text-xs text-white/60">
            <div className="font-medium mb-2">Debug Info:</div>
            <div>Step: {currentStep}</div>
            <div>Product ID: {productId || 'Not set'}</div>
            <div>Quantity: {quantity || 'Not set'}</div>
            <div>Price: ₹{price}</div>
            <div>Product Valid: {productId && products[productId] ? 'Yes' : 'No'}</div>
            <div>Listening: {isListening ? 'Yes' : 'No'}</div>
            <div>Processing: {isProcessing ? 'Yes' : 'No'}</div>
          </div>
        </div> */}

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
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-white/40">
                    👤
                  </div>
                </div>

                <div className="relative">
                  <input
                    type="text"
                    value={productId}
                    onChange={(e) => setProductId(e.target.value)}
                    placeholder="Product ID (1001, 1002, 1003)"
                    className="w-full p-4 bg-white/10 border border-white/20 rounded-2xl text-white placeholder-white/50 focus:outline-none focus:border-blue-400 backdrop-blur-sm transition-all"
                  />
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-white/40">
                    🏷️
                  </div>
                </div>

                <div className="relative">
                  <input
                    type="number"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    placeholder="Quantity"
                    className="w-full p-4 bg-white/10 border border-white/20 rounded-2xl text-white placeholder-white/50 focus:outline-none focus:border-blue-400 backdrop-blur-sm transition-all"
                  />
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-white/40">
                    🔢
                  </div>
                </div>

                <div className="relative">
                  <input
                    type="text"
                    value={`₹${price.toLocaleString()}`}
                    readOnly
                    placeholder="Price"
                    className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl text-green-400 placeholder-white/50 backdrop-blur-sm"
                  />
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-green-400">
                    💰
                  </div>
                </div>

                <button
                  onClick={() => {
                    if (productId && quantity && name) {
                      setPage('checkout');
                      if (language) readOrderSummary(language);
                    }
                  }}
                  disabled={!productId || !quantity || !name}
                  className="w-full p-4 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-2xl font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:from-purple-600 hover:to-blue-500 transform transition-all duration-200 hover:scale-105 shadow-lg"
                >
                  Continue Shopping ✨
                </button>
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
                <h1 className="text-3xl font-light text-white mb-2">Checkout</h1>
                <p className="text-white/60">Complete your order</p>
              </div>

              {/* Order Summary */}
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 mb-6 border border-white/20">
                <h2 className="text-xl font-semibold text-white mb-4 flex items-center">
                  <span className="mr-2">📦</span> Order Summary
                </h2>
                {productId && products[productId] ? (
                  <div className="space-y-2 text-white/80">
                    <div className="flex justify-between">
                      <span>Product:</span>
                      <span>{products[productId].name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Quantity:</span>
                      <span>{quantity || 0}</span>
                    </div>
                    <div className="flex justify-between font-semibold text-green-400 text-lg">
                      <span>Total:</span>
                      <span>₹{price.toLocaleString()}</span>
                    </div>
                  </div>
                ) : (
                  <div className="text-white/60">No product selected</div>
                )}
              </div>

              {/* Address Section */}
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 mb-6 border border-white/20">
                <h2 className="text-xl font-semibold text-white mb-4 flex items-center">
                  <span className="mr-2">📍</span> Delivery Address
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {Object.entries(address).map(([key, value]) => (
                    <input
                      key={key}
                      type="text"
                      value={value}
                      onChange={(e) => setAddress(prev => ({ ...prev, [key]: e.target.value }))}
                      placeholder={key.charAt(0).toUpperCase() + key.slice(1)}
                      className="p-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:border-blue-400 transition-all"
                    />
                  ))}
                </div>
              </div>

              {/* Payment Methods */}
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 mb-6 border border-white/20">
                <h2 className="text-xl font-semibold text-white mb-4 flex items-center">
                  <span className="mr-2">💳</span> Payment Method
                </h2>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    onClick={() => {
                      setPaymentMethod('COD');
                      if (language) confirmOrder(language);
                    }}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      paymentMethod === 'COD'
                        ? 'border-green-400 bg-green-400/20'
                        : 'border-white/20 bg-white/5 hover:bg-white/10'
                    } text-white text-center`}
                  >
                    <div className="text-2xl mb-2">💵</div>
                    <div>Cash on Delivery</div>
                  </button>
                  
                  <button
                    onClick={() => {
                      setPaymentMethod('Online');
                      setShowPaymentForm(true);
                    }}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      paymentMethod === 'Online'
                        ? 'border-blue-400 bg-blue-400/20'
                        : 'border-white/20 bg-white/5 hover:bg-white/10'
                    } text-white text-center`}
                  >
                    <div className="text-2xl mb-2">💳</div>
                    <div>Online Payment</div>
                  </button>
                </div>

                {showPaymentForm && paymentMethod === 'Online' && (
                  <div className="mt-6 space-y-4">
                    <h3 className="text-lg font-medium text-white mb-4">Card Details</h3>
                    <input
                      type="text"
                      placeholder="Card Number"
                      className="w-full p-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:border-blue-400"
                    />
                    <div className="grid grid-cols-2 gap-4">
                      <input
                        type="text"
                        placeholder="MM/YY"
                        className="p-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:border-blue-400"
                      />
                      <input
                        type="text"
                        placeholder="CVV"
                        className="p-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:border-blue-400"
                      />
                    </div>
                  </div>
                )}
              </div>

              <button
                onClick={() => language && confirmOrder(language)}
                className="w-full p-4 bg-gradient-to-r from-green-500 to-blue-600 text-white rounded-2xl font-semibold hover:from-blue-600 hover:to-green-500 transform transition-all duration-200 hover:scale-105 shadow-lg"
              >
                Complete Order 🚀
              </button>
            </div>
          </div>
        )}

        {/* WhatsApp Popup */}
        {showWhatsappPopup && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-30">
            <div className="bg-black/40 backdrop-blur-xl rounded-3xl p-8 border border-white/20 shadow-2xl max-w-md w-full mx-4">
              <div className="text-center mb-6">
                <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-r from-green-400 to-green-600 rounded-full flex items-center justify-center text-2xl">
                  📱
                </div>
                <h3 className="text-2xl font-light text-white mb-2">WhatsApp Delivery</h3>
                <p className="text-white/60">Enter your WhatsApp number</p>
              </div>
              
              <div className="space-y-4">
                <input
                  type="text"
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  placeholder="WhatsApp Number"
                  className="w-full p-4 bg-white/10 border border-white/20 rounded-2xl text-white placeholder-white/50 focus:outline-none focus:border-green-400"
                />
                
                <div className="flex space-x-4">
                  <button
                    onClick={() => setShowWhatsappPopup(false)}
                    className="flex-1 p-3 bg-white/10 border border-white/20 rounded-xl text-white hover:bg-white/20 transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      setShowWhatsappPopup(false);
                      language && speak(language === 'Hindi' ? 'रसीद व्हाट्सएप पर भेज दी गई है।' : 'Receipt sent to WhatsApp.', language);
                    }}
                    className="flex-1 p-3 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl hover:from-green-600 hover:to-green-500 transition-all"
                  >
                    Send 📤
                  </button>
                </div>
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
            <div className={`w-2 h-2 rounded-full ${['quantity', 'purchaseConfirm'].includes(currentStep) ? 'bg-blue-400' : 'bg-white/30'}`}></div>
            <div className={`w-2 h-2 rounded-full ${page === 'checkout' ? 'bg-green-400' : 'bg-white/30'}`}></div>
          </div>
        </div>

        {/* Voice Commands Help */}
        <div className="fixed bottom-6 left-6 bg-black/30 backdrop-blur-lg rounded-2xl p-4 border border-white/20 max-w-xs">
          <h4 className="text-white font-medium mb-2">💡 Voice Commands</h4>
          <div className="text-white/60 text-xs space-y-1">
            <div>• Say "Yes" or "हां" to confirm</div>
            <div>• Say "No" or "नहीं" to decline</div>
            <div>• Speak numbers clearly</div>
            <div>• Use Hindi or English</div>
            <div>• Click mic button to retry</div>
          </div>
        </div>
      </div>
    </div>
  );
}

const App = () => {
  return (
    <div>

      <VoiceShoppingApp />
          {/* <Receipt/> */}
    </div>
  );
};

export default App;