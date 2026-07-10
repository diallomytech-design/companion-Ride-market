import 'server-only';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const CHUNK_SIZE = 100; // Expo's push API limit per request

interface BulkPushResult {
  sent: number;
  failed: number;
}

export async function sendBulkPush(tokens: string[], title: string, body: string): Promise<BulkPushResult> {
  let sent = 0;
  let failed = 0;

  for (let i = 0; i < tokens.length; i += CHUNK_SIZE) {
    const chunk = tokens.slice(i, i + CHUNK_SIZE);
    const messages = chunk.map((to) => ({ to, title, body, sound: 'default' }));

    try {
      const res = await fetch(EXPO_PUSH_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(messages),
      });

      if (res.ok) {
        sent += chunk.length;
      } else {
        failed += chunk.length;
      }
    } catch (err) {
      console.error('[sendBulkPush] chunk failed:', err);
      failed += chunk.length;
    }
  }

  return { sent, failed };
}
