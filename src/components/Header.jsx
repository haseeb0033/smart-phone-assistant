import { History, RotateCcw } from 'lucide-react';

export default function Header({ onClear, onHistory }) {
  return (
    <header className="topbar">
      <div className="brand-mark"><span>SA</span></div>
      <div className="brand-copy">
        <strong>Smart Assistant</strong>
        <span>Personal helper</span>
      </div>
      <button className="icon-button" onClick={onClear} aria-label="Clear conversation" title="Clear conversation">
        <RotateCcw size={18} />
      </button>
      <button onClick={onHistory} className="icon-button" aria-label="Conversation history" title="Conversation history">
        <History size={19} />
      </button>
    </header>
  );
}
