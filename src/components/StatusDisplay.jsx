function StatusDisplay({ currentStep, isListening, isProcessing, currentQuestion, language }) {
  return (
    <div className="w-full max-w-4xl text-center mb-8">
      <div className="bg-black/30 backdrop-blur-lg rounded-2xl p-6 border border-white/20 shadow-2xl">
        <div className="flex items-center justify-center space-x-4 mb-4">
          <div className={`w-3 h-3 rounded-full ${
            isListening ? 'bg-red-400 animate-pulse' : 
            isProcessing ? 'bg-yellow-400 animate-spin' : 
            'bg-green-400'
          }`}></div>
          <span className="text-white/80 text-sm font-medium">
            {isListening ? 'Listening...' : isProcessing ? 'Processing...' : 'Ready'}
          </span>
        </div>
        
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
  );
}

export default StatusDisplay;
