import { ArrowUpRight, CalendarClock, Check, Globe2, MessageCircle, Phone, Search, Smartphone, X } from 'lucide-react';

const icons = { CALL_CONTACT: Phone, SEND_SMS: MessageCircle, SEND_MESSAGE: MessageCircle, SEND_WHATSAPP: MessageCircle, SET_REMINDER: CalendarClock, TRANSLATE: Globe2, EXPLAIN: Globe2, OPEN_WEBSITE: Globe2, OPEN_APP: Smartphone, SEARCH: Search };

export default function ActionCard({ action, onConfirm, onCancel }) {
  const Icon = icons[action.type] || ArrowUpRight;
  const details = action.details;
  return (
    <div className="action-card">
      <div className="action-heading"><div className="action-icon"><Icon size={17} /></div><span>Preview</span><span className="preview-tag">{action.type}</span></div>
      <div className="action-details">
        {details.contact && <div><span>Contact</span><strong>{details.contact}</strong></div>}
        {details.phoneNumber && <div><span>Phone number</span><strong>{details.phoneNumber}</strong></div>}
        {action.action && <div><span>Action</span><strong>{action.action}</strong></div>}
        {details.message && <div><span>Message</span><strong>“{details.message}”</strong></div>}
        {details.time && <div><span>Time</span><strong>{details.time}</strong></div>}
        {details.reminder && <div><span>Reminder</span><strong>{details.reminder}</strong></div>}
        {details.source && <div><span>Text</span><strong>{details.source}</strong></div>}
        {details.app && <div><span>App</span><strong>{details.app}</strong></div>}
        {details.query && <div><span>Search</span><strong>{details.query}</strong></div>}
      </div>
      <div className="action-buttons">
        <button className="confirm-button" onClick={onConfirm}><Check size={16} /> Confirm</button>
        <button className="cancel-button" onClick={onCancel}><X size={16} /> Cancel</button>
      </div>
    </div>
  );
}
