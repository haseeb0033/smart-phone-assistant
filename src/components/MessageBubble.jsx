import { Bot, UserRound } from 'lucide-react';
import ActionCard from './ActionCard';

export default function MessageBubble({ message, pendingAction, onConfirm, onCancel }) {
  const isUser = message.role === 'user';
  return (
    <div className={`message-row ${isUser ? 'user-row' : 'assistant-row'}`}>
      {!isUser && <div className="avatar"><Bot size={16} /></div>}
      <div className="message-stack">
        <div className={`message-bubble ${isUser ? 'user-bubble' : 'assistant-bubble'} ${message.status || ''}`}>
          {message.text}
        </div>
        {message.openUrl && <a className="result-open-button" href={message.openUrl} target="_blank" rel="noreferrer">{message.openLabel || 'Open'}</a>}
        <span className="message-time">{message.time}</span>
        {!isUser && message.intent && pendingAction === message.intent && (
          <ActionCard action={message.intent} onConfirm={onConfirm} onCancel={onCancel} />
        )}
      </div>
      {isUser && <div className="avatar user-avatar"><UserRound size={16} /></div>}
    </div>
  );
}
