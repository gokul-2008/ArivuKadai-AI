import { useCallback, useEffect, useState } from 'react';

/**
 * Browser SpeechSynthesis hook with enhanced Tamil (ta-IN) voice selection and graceful fallback.
 */
export function useSpeechSynthesis() {
  const isSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [hasTamilVoice, setHasTamilVoice] = useState(false);

  // Cache available voices and detect Tamil voice
  useEffect(() => {
    if (!isSupported) return;

    const checkVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      const tamilFound = voices.some(
        (v) =>
          v.lang.toLowerCase().startsWith('ta') ||
          v.name.toLowerCase().includes('tamil') ||
          v.name.toLowerCase().includes('தமிழ்')
      );
      setHasTamilVoice(tamilFound);
    };

    checkVoices();
    window.speechSynthesis.onvoiceschanged = checkVoices;
  }, [isSupported]);

  const stop = useCallback(() => {
    if (!isSupported) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore cancel error
    }
    setIsSpeaking(false);
  }, [isSupported]);

  const speak = useCallback(
    (text, language = 'en-IN') => {
      if (!isSupported || !text) return;
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = language;
        utterance.rate = 0.95;
        utterance.pitch = 1.0;

        const voices = window.speechSynthesis.getVoices();
        const isTamil = language.toLowerCase().startsWith('ta');

        if (isTamil) {
          // Look for ta-IN or any Tamil voice
          const tamilVoice = voices.find(
            (v) =>
              v.lang.toLowerCase() === 'ta-in' ||
              v.lang.toLowerCase() === 'ta_in' ||
              v.lang.toLowerCase().startsWith('ta') ||
              v.name.toLowerCase().includes('tamil')
          );
          if (tamilVoice) {
            utterance.voice = tamilVoice;
          }
        } else {
          const engVoice = voices.find(
            (v) =>
              v.lang.toLowerCase() === 'en-in' ||
              v.lang.toLowerCase().startsWith('en')
          );
          if (engVoice) {
            utterance.voice = engVoice;
          }
        }

        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);

        window.speechSynthesis.speak(utterance);
      } catch {
        setIsSpeaking(false);
      }
    },
    [isSupported]
  );

  return { isSupported, isSpeaking, hasTamilVoice, speak, stop };
}
