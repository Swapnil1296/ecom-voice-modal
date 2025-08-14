import { useSpeechRecognition } from "../pages/VoiceShoppingApp";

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

export default QuantityInput;