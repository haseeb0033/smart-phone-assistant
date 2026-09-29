import { ArrowUp } from 'lucide-react';
import { useRef, useState } from 'react';
import VoiceButton from './VoiceButton';

export default function TextInput({ onSubmit, isListening, setIsListening, onVoiceMessage }) {
  const [value, setValue] = useState('');
  const recognitionRef = useRef(null);
  const speechSupported = 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window;

  function startVoice() {
    if (!speechSupported) {
      onVoiceMessage('Voice input is not supported in this browser. You can still type your command.');
      return;
    }
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new Recognition();
    recognition.lang = navigator.language?.toLowerCase().startsWith('ur') ? 'ur-PK' : 'en-US';
    recognition.interimResults = false;
    recognition.onstart = () => onVoiceMessage('Listening...');
    recognition.onresult = (event) => {
      setValue(event.results[0][0].transcript);
      onVoiceMessage('Voice captured. Review it, then press send.');
    };
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => {
      setIsListening(false);
      onVoiceMessage('I could not hear that. Please try again or type your command.');
    };
    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  }

  function submit(event) {
    event.preventDefault();
    onSubmit(value);
    setValue('');
  }

  return (
    <form className="composer" onSubmit={submit}>
      <VoiceButton isListening={isListening} onClick={startVoice} disabled={!speechSupported && isListening} />
      <input value={value} onChange={(event) => setValue(event.target.value)} placeholder="Ask me anything..." aria-label="Message assistant" />
      <button className="send-button" type="submit" aria-label="Send message" title="Send message"><ArrowUp size={20} /></button>
    </form>
  );
}
