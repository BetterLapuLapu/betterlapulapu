import '@fontsource/arimo/400.css';
import '@fontsource/arimo/700.css';
import { continueRender, delayRender } from 'remotion';

// Frames must not be drawn before the lettering has loaded
const handle = delayRender('Loading fonts');
Promise.all(
  ['400 40px Arimo', '700 40px Arimo'].map(font => document.fonts.load(font))
).then(() => continueRender(handle));
