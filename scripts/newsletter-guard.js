import { isNewsletterSendWindow } from '../src/indicators.js';

const now = new Date();
const shouldSend = isNewsletterSendWindow(now);

if (!shouldSend) {
  console.log('false');
  process.exit(0);
}

console.log('true');
