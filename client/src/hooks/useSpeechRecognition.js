import { useCallback, useEffect, useRef, useState } from 'react';

const getSpeechRecognitionCtor = () => {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
};

/**
 * Browser Web Speech API hook with Tamil (ta-IN) & English language selection,
 * duplicate prevention, transcript fallback, and clear error reporting.
 */
export function useSpeechRecognition({ language = 'en-IN', onResult } = {}) {
  const SpeechRecognition = getSpeechRecognitionCtor();
  const isSupported = Boolean(SpeechRecognition);

  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [error, setError] = useState(null);
  const recognitionRef = useRef(null);
  const onResultRef = useRef(onResult);
  const processedRef = useRef(false);

  useEffect(() => {
    onResultRef.current = onResult;
  }, [onResult]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors if recognition already ended
      }
    }
    setIsListening(false);
  }, []);

  const startListening = useCallback(() => {
    if (!SpeechRecognition) {
      setError(
        language.startsWith('ta')
          ? 'இந்த உலாவியில் தமிழ் குரல் அறிதல் ஆதரிக்கப்படவில்லை. கீழே உள்ள பெட்டியில் தட்டச்சு செய்யவும்.'
          : 'Speech recognition is not supported in this browser. Please type your command below.'
      );
      return;
    }

    setError(null);
    setInterimTranscript('');
    processedRef.current = false;

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore abort errors
      }
    }

    const recognition = new SpeechRecognition();
    recognition.lang = language;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.continuous = false;

    let accumulatedText = '';
    let latestInterim = '';

    recognition.onstart = () => {
      setIsListening(true);
      processedRef.current = false;
    };

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const piece = event.results[i][0]?.transcript || '';
        if (event.results[i].isFinal) {
          accumulatedText += (accumulatedText ? ' ' : '') + piece;
        } else {
          interim += piece;
        }
      }
      latestInterim = interim;
      setInterimTranscript((accumulatedText + ' ' + interim).trim());
    };

    recognition.onerror = (event) => {
      const isTamil = language.startsWith('ta');
      const messages = {
        'not-allowed': isTamil
          ? 'மைக்ரோஃபோன் அனுமதி மறுக்கப்பட்டது. தயவுசெய்து அனுமதி வழங்கவும் அல்லது கீழே தட்டச்சு செய்யவும்.'
          : 'Microphone permission denied. Please allow mic access or type your command below.',
        'no-speech': isTamil
          ? 'குரல் கேட்கவில்லை. மைக்ரோஃபோனில் தெளிவாகப் பேசவும் அல்லது மீண்டும் முயற்சிக்கவும்.'
          : 'No speech detected. Please speak clearly into your microphone or try again.',
        'audio-capture': isTamil
          ? 'மைக்ரோஃபோன் கிடைக்கவில்லை. கீழே உங்கள் கட்டளையை தட்டச்சு செய்யலாம்.'
          : 'No microphone was found on this device. You can type your command below.',
        'language-not-supported': isTamil
          ? 'இந்த உலாவியில் தமிழ் (ta-IN) குரல் அறிதல் ஆதரிக்கப்படவில்லை. கீழே உள்ள கட்டளை பெட்டியைப் பயன்படுத்தவும்.'
          : 'Selected language is not supported by your browser voice engine.',
        network: isTamil
          ? 'குரல் சேவை நெட்வொர்க் பிழை. இணைய இணைப்பை சரிபார்க்கவும் அல்லது கீழே தட்டச்சு செய்யவும்.'
          : 'Speech service network error. You can type your command below.',
      };
      setError(messages[event.error] || `Voice error (${event.error}). You can type your command below.`);
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
      // Fallback: if accumulated final text was empty, use latest interim piece so words aren't lost
      const bestTranscript = (accumulatedText || latestInterim).trim();
      if (bestTranscript && !processedRef.current) {
        processedRef.current = true;
        if (onResultRef.current) {
          onResultRef.current(bestTranscript);
        }
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      setError(
        language.startsWith('ta')
          ? 'மைக்ரோஃபோனைத் தொடங்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.'
          : 'Could not start microphone. Please try again or type manually.'
      );
      setIsListening(false);
    }
  }, [SpeechRecognition, language]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore cleanup errors
        }
      }
    };
  }, []);

  return {
    isSupported,
    isListening,
    interimTranscript,
    error,
    setError,
    startListening,
    stopListening,
  };
}
