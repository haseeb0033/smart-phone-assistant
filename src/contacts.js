const DEMO_CONTACTS = {
  Ali: '+923001234567',
  Ahmed: '+923111234567',
  Ammi: '+923221234567',
};

export function resolveContact(name) {
  if (!name || typeof name !== 'string') return null;

  const normalizedName = name.trim().toLowerCase();
  const contactName = Object.keys(DEMO_CONTACTS).find((contact) => contact.toLowerCase() === normalizedName);
  return contactName ? { name: contactName, phoneNumber: DEMO_CONTACTS[contactName] } : null;
}

export function getDemoContacts() {
  return Object.entries(DEMO_CONTACTS).map(([name, phoneNumber]) => ({ name, phoneNumber }));
}
