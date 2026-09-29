import { Mic, MicOff } from 'lucide-react';

export default function VoiceButton({ isListening, onClick, disabled }) {
  return (
    <button className={`voice-button ${isListening ? 'listening' : ''}`} onClick={onClick} disabled={disabled} aria-label={isListening ? 'Stop listening' : 'Start voice input'} title={isListening ? 'Stop listening' : 'Start voice input'}>
      {isListening ? <MicOff size={22} /> : <Mic size={22} />}
    </button>
  );
}
