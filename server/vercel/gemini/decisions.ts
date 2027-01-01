import type { IncomingMessage, ServerResponse } from 'node:http';
import { sendJson } from '../../lib/http';

// Retired clients must not forward profile data or credentials to a model provider.
export default function handler(_req: IncomingMessage, res: ServerResponse) {
  sendJson(res, 410, { error: 'City planning now runs locally.' });
}
