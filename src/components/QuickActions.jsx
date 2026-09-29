import { CalendarClock, Languages, Phone, Search } from 'lucide-react';

const actionIcons = [Phone, CalendarClock, Languages, Search];

export default function QuickActions({ suggestions, onSelect }) {
  return (
    <div className="quick-actions">
      <p>Try asking</p>
      <div className="suggestion-grid">
        {suggestions.map((suggestion, index) => {
          const Icon = actionIcons[index];
          return <button key={suggestion} onClick={() => onSelect(suggestion)}><Icon size={15} />{suggestion}</button>;
        })}
      </div>
    </div>
  );
}
