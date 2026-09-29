export function createConversationContext() {
  return {
    lastIntent: null,
    lastContact: null,
    lastMessage: null,
    lastAction: null,
    lastTarget: null,
    lastQuestion: null,
    pendingAction: null,
    pendingConfirmation: null,
    weatherRequest: null,
  };
}

export function updateConversationContext(previous, plan) {
  const current = previous || createConversationContext();
  const details = plan?.details || {};
  const contact = details.contact || current.lastContact || null;
  const message = details.message || current.lastMessage || null;
  const isPendingInput = Boolean(details.pending || details.requiresInput);
  const isSensitive = ['CALL_CONTACT', 'SEND_MESSAGE', 'SEND_SMS', 'SEND_WHATSAPP', 'SET_REMINDER'].includes(plan?.type);
  const pendingAction = isSensitive && !isPendingInput && !details.requiresClarification ? plan : null;

  return {
    ...current,
    lastIntent: details.contextIntent || plan?.intent || plan?.type || current.lastIntent,
    lastContact: contact,
    lastMessage: message,
    lastAction: plan?.action || current.lastAction,
    lastTarget: details.app || contact || current.lastTarget || null,
    lastQuestion: details.pending || details.requiresInput ? plan.reply : null,
    pendingAction,
    pendingConfirmation: pendingAction,
    weatherRequest: plan?.type === 'WEATHER'
      ? details.weatherError ? { ...details, originalCommand: details.originalCommand } : null
      : current.weatherRequest,
  };
}

export function clearConversationContext() {
  return createConversationContext();
}
