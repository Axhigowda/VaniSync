import { useCallback, useEffect, useRef, useState } from 'react';

export type VoiceLanguageCode = 'en-IN' | 'kn-IN' | 'hi-IN' | 'ta-IN' | 'te-IN';

export const VOICE_LANGUAGES: { code: VoiceLanguageCode; label: string; short: string }[] = [
  { code: 'en-IN', label: 'English (India)', short: 'EN' },
  { code: 'kn-IN', label: 'Kannada (ಕನ್ನಡ)', short: 'KN' },
  { code: 'hi-IN', label: 'Hindi (हिन्दी)', short: 'HI' },
  { code: 'ta-IN', label: 'Tamil (தமிழ்)', short: 'TA' },
  { code: 'te-IN', label: 'Telugu (తెలుగు)', short: 'TE' },
];

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [index: number]: { transcript: string };
    };
  };
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function useVoiceSpeech() {
  const [recognitionLang, setRecognitionLang] = useState<VoiceLanguageCode>('en-IN');
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [micError, setMicError] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [lastSpokenText, setLastSpokenText] = useState<string>('');
  const [ttsMuted, setTtsMuted] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const getRecognitionCtor = (): (new () => SpeechRecognitionLike) | null => {
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    return w.SpeechRecognition || w.webkitSpeechRecognition || null;
  };

  const micSupported = typeof window !== 'undefined' && Boolean(getRecognitionCtor());

  // Always speak TTS confirmations and proactive alerts strictly in English
  const speak = useCallback(
    (text: string) => {
      if (!text) return;
      setLastSpokenText(text);
      if (ttsMuted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'en-IN';
        utterance.rate = 1.03;
        utterance.pitch = 1.0;
        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);
        window.speechSynthesis.speak(utterance);
      } catch {
        setIsSpeaking(false);
      }
    },
    [ttsMuted]
  );

  const stopSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const startListening = useCallback(
    (onFinal: (transcript: string) => void, langOverride?: VoiceLanguageCode) => {
      setMicError(null);
      const Ctor = getRecognitionCtor();
      if (!Ctor) {
        setMicError(
          'Live microphone requires Chrome/Edge Web Speech API. Use multilingual preset voice buttons or type below.'
        );
        return;
      }

      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }

      const activeLang = langOverride || recognitionLang;
      const recognition = new Ctor();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = activeLang;

      let finalBuffer = '';

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const chunk = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalBuffer += chunk + ' ';
          } else {
            interim += chunk;
          }
        }
        setInterimTranscript((finalBuffer + interim).trim());
      };

      recognition.onerror = (e: { error: string }) => {
        if (e.error === 'language-not-supported') {
          setMicError(
            `Browser does not support native speech recognition for ${activeLang}. Switch to en-IN or use the multilingual preset buttons below.`
          );
        } else {
          setMicError(
            `Mic error (${e.error}) for ${activeLang}. Try preset voice buttons or text input.`
          );
        }
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
        const cleaned = finalBuffer.trim();
        setInterimTranscript('');
        if (cleaned) {
          onFinal(cleaned);
        }
      };

      recognitionRef.current = recognition;
      try {
        recognition.start();
        setIsListening(true);
      } catch {
        setMicError('Could not start microphone.');
        setIsListening(false);
      }
    },
    [recognitionLang]
  );

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
    setIsListening(false);
  }, []);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  return {
    recognitionLang,
    setRecognitionLang,
    micSupported,
    isListening,
    interimTranscript,
    micError,
    isSpeaking,
    lastSpokenText,
    ttsMuted,
    setTtsMuted,
    speak,
    stopSpeaking,
    startListening,
    stopListening,
  };
}
