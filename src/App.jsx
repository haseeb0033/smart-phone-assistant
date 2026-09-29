import { useEffect, useState } from 'react';
import { Bot, Check, RotateCcw, ShieldCheck, Sparkles, X } from 'lucide-react';
import { detectIntentWithAi, getAiUnavailableMessage, hasGeminiConfig } from './aiService';
import { getSuggestions, resolveConversationInput } from './assistantEngine';
import { createConversationContext, updateConversationContext } from './conversationContext';
import { executeBrowserAction } from './browserActions';
import { getWeather } from './weatherService';
import Header from './components/Header';
import ChatWindow from './components/ChatWindow';
import TextInput from './components/TextInput';
import QuickActions from './components/QuickActions';

const starterMessage = {
  id: 'welcome',
  role: 'assistant',
  text: 'Hi, I am your Smart Phone Assistant. Tell me what you need, and I will show you a safe preview before anything happens.',
  time: 'Now',
};

function createId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export default function App() {
  const [messages, setMessages] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('spa-messages'));
      return Array.isArray(stored) && stored.length ? stored : [starterMessage];
    } catch {
      return [starterMessage];
    }
  });
  const [pendingAction, setPendingAction] = useState(null);
  const [conversationContext, setConversationContext] = useState(createConversationContext);
  const [isListening, setIsListening] = useState(false);
  const [voiceMessage, setVoiceMessage] = useState('');
  const aiReady = hasGeminiConfig();

  useEffect(() => {
    try {
      localStorage.setItem('spa-messages', JSON.stringify(messages));
    } catch {
    }
  }, [messages]);

  async function submitMessage(text) {
    const cleanText = text.trim();
    if (!cleanText) {
      setMessages((current) => [...current, {
        id: createId(), role: 'assistant', text: 'Please type or say something first.', time: 'Now',
      }]);
      return;
    }

    const now = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const aiEnabled = hasGeminiConfig();
    const followUp = resolveConversationInput(cleanText, conversationContext);

    setMessages((current) => [...current, { id: createId(), role: 'user', text: cleanText, time: now }]);

    if (followUp?.kind === 'confirm' && pendingAction) {
      setConversationContext(null);
      confirmAction();
      return;
    }

    if (followUp?.kind === 'cancel' && pendingAction) {
      setConversationContext(null);
      cancelAction();
      return;
    }

    let intent;
    let weatherAlreadyFetched = false;
    if (followUp?.kind === 'weather-retry') {
      const weather = await getWeather(followUp.request.location);
      const { weatherError, originalCommand, ...requestDetails } = followUp.request;
      weatherAlreadyFetched = true;
      intent = {
        type: 'WEATHER',
        intent: 'WEATHER',
        label: 'Check weather',
        reply: weather.reply,
        details: { ...requestDetails, ...weather.details, ...(weatherError ? { weatherError } : {}), ...(originalCommand ? { originalCommand } : {}) },
        parameters: { ...requestDetails, ...weather.details, ...(weatherError ? { weatherError } : {}), ...(originalCommand ? { originalCommand } : {}) },
        language: followUp.request.language || 'english',
        confidence: 0.94,
        source: 'local',
        action: 'Get weather',
      };
    } else {
      intent = followUp?.type ? followUp : await detectIntentWithAi(cleanText);
    }
    if (intent.type === 'WEATHER' && !weatherAlreadyFetched) {
      const weather = await getWeather(intent.details.location);
      intent = {
        ...intent,
        reply: weather.reply,
        details: { ...intent.details, ...weather.details, ...(weather.details.weatherError ? { originalCommand: cleanText } : {}) },
      };
      intent.parameters = intent.details;
    }

    setMessages((current) => {
      const next = [...current];
      if (!aiEnabled) {
        next.push({ id: createId(), role: 'assistant', text: getAiUnavailableMessage(), time: now, status: 'info' });
      }

      next.push({ id: createId(), role: 'assistant', text: intent.reply, intent, time: now });
      return next;
    });

    const needsConfirmation = !['GENERAL_CHAT', 'WEATHER', 'EXPLAIN', 'TRANSLATE'].includes(intent.type)
      && !intent.details.pending
      && !intent.details.requiresClarification;
    setPendingAction(needsConfirmation ? intent : null);
    setConversationContext(updateConversationContext(conversationContext, intent));
  }

  function confirmAction() {
    if (!pendingAction) return;
    const result = executeBrowserAction(pendingAction);
    setMessages((current) => [...current, {
      id: createId(),
      role: 'assistant',
      text: result.message,
      status: result.status,
      openUrl: result.fallbackUrl,
      openLabel: result.fallbackLabel,
      time: 'Now',
    }]);
    setPendingAction(null);
    setConversationContext(createConversationContext());
  }

  function cancelAction() {
    setMessages((current) => [...current, {
      id: createId(), role: 'assistant', text: 'Cancelled. Nothing was changed.', status: 'cancelled', time: 'Now',
    }]);
    setPendingAction(null);
    setConversationContext(createConversationContext());
  }

  function clearConversation() {
    setMessages([starterMessage]);
    setPendingAction(null);
    setConversationContext(createConversationContext());
  }

  return (
    <main className="app-shell">
      <div className="app-frame">
        <Header onClear={clearConversation} />
        <section className="hero-strip" aria-label="Assistant status">
          <div className="hero-icon"><Bot size={22} strokeWidth={2.4} /></div>
          <div className="hero-copy">
            <p className="eyebrow"><span className={`status-dot ${aiReady ? 'ai-on' : ''}`} /> {aiReady ? 'AI mode live' : 'Fallback mode'}</p>
            <h1>Your day, a little simpler.</h1>
          </div>
          <div className={`ai-badge ${aiReady ? 'on' : 'off'}`}>{aiReady ? 'AI ON' : 'AI OFF'}</div>
          <Sparkles className="hero-sparkle" size={21} />
        </section>
        <section className="chat-section">
          <ChatWindow messages={messages} pendingAction={pendingAction} onConfirm={confirmAction} onCancel={cancelAction} />
          {messages.length <= 3 && <QuickActions suggestions={getSuggestions()} onSelect={submitMessage} />}
        </section>
        <div className="input-dock">
          <TextInput onSubmit={submitMessage} isListening={isListening} setIsListening={setIsListening} onVoiceMessage={setVoiceMessage} />
          {voiceMessage && <div className="input-feedback" role="status">{voiceMessage}</div>}
          <div className="safety-note"><ShieldCheck size={14} /> Preview first. You stay in control.</div>
        </div>
      </div>
    </main>
  );
}
