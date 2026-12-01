export function createTestEmailAdapter() {
  const messages = [];
  return {
    messages,
    send: async (message) => { messages.push(message); },
  };
}

export function linkFromEmail(message) {
  return new URL(message.text.split('\n').find((line) => line.startsWith('http')));
}
