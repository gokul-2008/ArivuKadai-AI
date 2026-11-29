import { useEffect, useState } from 'react';
import { Mic, MicOff, Send, AlertTriangle, CheckCircle2, Sparkles, Loader2, X, Volume2, VolumeX } from 'lucide-react';
import { api } from '../services/api';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis';
import { TransactionConfirmCard } from './TransactionConfirmCard';
import { BalanceEnquiryCard } from './BalanceEnquiryCard';
import { useToast } from './Toast';

const SAMPLE_COMMANDS = {
  'ta-IN': [
    'ரவி முன்னூறு ரூபாய் மளிகை கடன் வாங்கினார்',
    'ரவி நூறு ரூபாய் கொடுத்தார்',
    'ரவிக்கு எவ்வளவு பாக்கி?',
    'இன்று விற்பனை எவ்வளவு?',
    'யாருக்கு அதிக பாக்கி உள்ளது?',
    'மொத்த பாக்கி எவ்வளவு?',
  ],
  tanglish: [
    'Ravi 300 rooba provisions credit',
    'Ravi 100 rooba kuduthaar',
    'Ravi ku evlo balance?',
    'Inniku sales evlo?',
    'Ravi 100 rooba baaki kattinar',
  ],
  'en-IN': [
    'Ravi bought groceries worth 300 rupees on credit today',
    'Ravi paid 100 rupees in cash',
    'How much does Ravi owe me?',
    'Show my total outstanding',
    "Show today's credit transactions",
    'Who owes the most?',
  ],
};

function createClientRequestId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function VoiceAssistant({ customers, onTransactionSaved }) {
  const [selectedLangMode, setSelectedLangMode] = useState('ta-IN');
  const [transcript, setTranscript] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [pendingDraft, setPendingDraft] = useState(null);
  const [clientRequestId, setClientRequestId] = useState(null);
  const [enquiryResult, setEnquiryResult] = useState(null);
  const [statusMessage, setStatusMessage] = useState(null);
  const [parseError, setParseError] = useState(null);
  const [ttsEnabled, setTtsEnabled] = useState(true);

  const { showToast } = useToast();
  const tts = useSpeechSynthesis();

  // For Tanglish, we use ta-IN engine in browser speech recognition
  const actualSpeechLang = selectedLangMode === 'en-IN' ? 'en-IN' : 'ta-IN';

  const processCommandText = async (inputText) => {
    const cleaned = (inputText || '').trim();
    if (!cleaned) {
      setParseError('Please speak or type a command first.');
      return;
    }

    setParseError(null);
    setStatusMessage(null);
    setPendingDraft(null);
    setEnquiryResult(null);
    setIsParsing(true);

    try {
      const response = await api.parseVoiceCommand({
        transcript: cleaned,
        language: actualSpeechLang,
      });

      if (response.intent === 'RECORD_TRANSACTION' && response.draft) {
        setPendingDraft(response.draft);
        setClientRequestId(createClientRequestId());
        showToast('Review transaction preview before confirming', 'info');
      } else if (response.enquiry) {
        setEnquiryResult(response);
        if (response.enquiry.spokenText && tts.isSupported && ttsEnabled) {
          tts.speak(response.enquiry.spokenText, actualSpeechLang);
        }
      } else {
        const errMsg = response.error || 'Could not understand the command.';
        setParseError(errMsg);
        showToast(errMsg, 'error');
      }
    } catch (err) {
      const errMsg = err.message || 'Failed to process voice command.';
      setParseError(errMsg);
      showToast(errMsg, 'error');
    } finally {
      setIsParsing(false);
    }
  };

  const speech = useSpeechRecognition({
    language: actualSpeechLang,
    onResult: (finalText) => {
      setTranscript(finalText);
      processCommandText(finalText);
    },
  });

  useEffect(() => {
    if (speech.isListening && speech.interimTranscript) {
      setTranscript(speech.interimTranscript);
    }
  }, [speech.isListening, speech.interimTranscript]);

  const handleMicClick = () => {
    setParseError(null);
    speech.setError(null);
    if (speech.isListening) {
      speech.stopListening();
    } else {
      tts.stop();
      speech.startListening();
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    processCommandText(transcript);
  };

  const handleConfirmTransaction = async () => {
    if (!pendingDraft || isSaving) return;

    const amountNum = Number(pendingDraft.amount);
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      setParseError('Please enter a valid positive amount greater than 0.');
      return;
    }
    if (!pendingDraft.customer_name?.trim()) {
      setParseError('Customer name is required.');
      return;
    }
    if (!pendingDraft.description?.trim()) {
      setParseError('Transaction description is required.');
      return;
    }

    setIsSaving(true);
    setParseError(null);

    try {
      let customerId = pendingDraft.customer_id;

      // Create customer first if new
      if (!customerId) {
        const createdCustomer = await api.createCustomer({
          name: pendingDraft.customer_name.trim(),
        });
        customerId = createdCustomer.customer.id;
      }

      const saved = await api.createTransaction({
        customer_id: customerId,
        type: pendingDraft.type,
        amount: amountNum,
        description: pendingDraft.description.trim(),
        transaction_date: pendingDraft.transaction_date,
        client_request_id: clientRequestId,
      });

      const updatedBalance = saved.customer?.outstanding_balance ?? 0;
      const isTamil = actualSpeechLang.startsWith('ta');
      const typeWordTamil = pendingDraft.type === 'CREDIT' ? 'கடன்' : 'பணம் வரவு';
      const typeWord = pendingDraft.type === 'CREDIT' ? 'Credit' : 'Payment';
      const successText = isTamil
        ? `${saved.customer.name} - ₹${amountNum.toLocaleString('en-IN')} ${typeWordTamil} சேமிக்கப்பட்டது. புதிய பாக்கி: ₹${Number(updatedBalance).toLocaleString('en-IN')}.`
        : `${typeWord} of ₹${amountNum.toLocaleString('en-IN')} saved for ${saved.customer.name}. Updated balance: ₹${Number(updatedBalance).toLocaleString('en-IN')}.`;

      setStatusMessage(successText);
      showToast(successText, 'success');
      setPendingDraft(null);
      setClientRequestId(null);
      setTranscript('');

      if (tts.isSupported && ttsEnabled) {
        tts.speak(successText, actualSpeechLang);
      }
      if (onTransactionSaved) {
        await onTransactionSaved();
      }
    } catch (err) {
      const errMsg = err.message || 'Could not save transaction.';
      setParseError(errMsg);
      showToast(errMsg, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const samples = SAMPLE_COMMANDS[selectedLangMode] || SAMPLE_COMMANDS['ta-IN'];

  return (
    <section className="voice-hero" aria-label="Voice Assistant">
      <div className="voice-top-bar">
        <div className="voice-heading">
          <Sparkles size={22} color="#0d9488" />
          <div>
            <h2>Voice Kirana Ledger</h2>
            <p>Speak naturally in Tamil, Tanglish, or English to record Udhaar and payments</p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {tts.isSupported && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setTtsEnabled(!ttsEnabled)}
              title={ttsEnabled ? 'Voice responses active' : 'Voice responses muted'}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              {ttsEnabled ? <Volume2 size={16} color="var(--teal-600)" /> : <VolumeX size={16} />}
              <span style={{ fontSize: '0.78rem' }}>{ttsEnabled ? 'Voice On' : 'Voice Off'}</span>
            </button>
          )}

          <div className="lang-toggle" role="group" aria-label="Voice language selection">
            <button
              type="button"
              className={`lang-pill ${selectedLangMode === 'ta-IN' ? 'active' : ''}`}
              onClick={() => setSelectedLangMode('ta-IN')}
              aria-pressed={selectedLangMode === 'ta-IN'}
            >
              தமிழ் (Tamil)
            </button>
            <button
              type="button"
              className={`lang-pill ${selectedLangMode === 'tanglish' ? 'active' : ''}`}
              onClick={() => setSelectedLangMode('tanglish')}
              aria-pressed={selectedLangMode === 'tanglish'}
            >
              Tanglish
            </button>
            <button
              type="button"
              className={`lang-pill ${selectedLangMode === 'en-IN' ? 'active' : ''}`}
              onClick={() => setSelectedLangMode('en-IN')}
              aria-pressed={selectedLangMode === 'en-IN'}
            >
              English
            </button>
          </div>
        </div>
      </div>

      <div className="voice-controls-grid">
        <div className="mic-stage">
          <div className="mic-button-wrapper">
            <button
              type="button"
              className={`mic-button ${speech.isListening ? 'listening' : ''} ${isParsing ? 'parsing' : ''}`}
              onClick={handleMicClick}
              disabled={isParsing || isSaving}
              aria-label={isParsing ? 'Processing voice command' : speech.isListening ? 'Stop listening' : 'Start voice command'}
              title={isParsing ? 'Processing...' : speech.isSupported ? 'Click to speak' : 'Browser voice unavailable — use text input'}
            >
              {isParsing ? (
                <Loader2 className="spin" size={38} />
              ) : speech.isListening ? (
                <MicOff size={38} />
              ) : (
                <Mic size={38} />
              )}
            </button>
          </div>

          {speech.isListening ? (
            <div className="sound-wave" aria-label="Microphone listening animation">
              <span className="wave-bar" />
              <span className="wave-bar" />
              <span className="wave-bar" />
              <span className="wave-bar" />
              <span className="wave-bar" />
              <span className="wave-bar" />
            </div>
          ) : (
            <span className="mic-status-label" aria-live="polite">
              {isParsing
                ? 'Processing command...'
                : speech.isSupported
                ? 'Tap Mic to Speak'
                : 'Mic Unsupported (Type Below)'}
            </span>
          )}
        </div>

        <div className="transcript-box">
          <form className="transcript-input-row" onSubmit={handleFormSubmit}>
            <input
              type="text"
              className="transcript-input"
              aria-label="Spoken command or text input"
              placeholder={
                selectedLangMode === 'ta-IN'
                  ? 'எ.கா: ரவி முன்னூறு ரூபாய் மளிகை கடன் வாங்கினார்...'
                  : selectedLangMode === 'tanglish'
                  ? 'e.g. "Ravi 300 rooba provisions credit"'
                  : 'e.g. "Ravi bought groceries worth 300 rupees on credit today"'
              }
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
            />
            <button
              type="submit"
              className="voice-process-btn"
              disabled={isParsing || !transcript.trim()}
            >
              <Send size={15} />
              {isParsing ? 'Parsing...' : 'Process'}
            </button>
          </form>

          <div className="sample-chips">
            <span className="sample-chips-label">Try Voice Command:</span>
            {samples.map((cmd) => (
              <button
                key={cmd}
                type="button"
                className="sample-chip"
                onClick={() => {
                  setTranscript(cmd);
                  processCommandText(cmd);
                }}
              >
                {cmd}
              </button>
            ))}
          </div>
        </div>
      </div>

      {!speech.isSupported && (
        <div className="voice-banner warn">
          <AlertTriangle size={16} />
          <span>
            Web Speech API is not supported in this browser. You can type or tap any sample command above.
          </span>
        </div>
      )}

      {(speech.error || parseError) && (
        <div className="voice-banner error" role="alert">
          <AlertTriangle size={16} />
          <span>{speech.error || parseError}</span>
        </div>
      )}

      {statusMessage && (
        <div className="voice-banner success" role="status">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1 }}>
            <CheckCircle2 size={16} />
            <span>{statusMessage}</span>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ padding: '2px 6px', color: 'inherit' }}
            onClick={() => setStatusMessage(null)}
            aria-label="Dismiss message"
          >
            <X size={14} />
          </button>
        </div>
      )}

      <TransactionConfirmCard
        draft={pendingDraft}
        customers={customers}
        onChange={setPendingDraft}
        onConfirm={handleConfirmTransaction}
        onCancel={() => {
          setPendingDraft(null);
          setClientRequestId(null);
        }}
        isSaving={isSaving}
      />

      <BalanceEnquiryCard
        result={enquiryResult}
        ttsSupported={tts.isSupported && ttsEnabled}
        isSpeaking={tts.isSpeaking}
        onSpeak={(text) => tts.speak(text, actualSpeechLang)}
        onStopSpeak={tts.stop}
        onClose={() => {
          tts.stop();
          setEnquiryResult(null);
        }}
      />
    </section>
  );
}
