import MessageBubble from './MessageBubble';

export default function ChatWindow({ messages, pendingAction, onConfirm, onCancel }) {
  return (
    <div className="chat-window" aria-live="polite">
      {messages.map((message) => <MessageBubble key={message.id} message={message} pendingAction={pendingAction} onConfirm={onConfirm} onCancel={onCancel} />)}
    </div>
  );
}
