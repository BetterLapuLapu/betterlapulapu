import { Composition } from 'remotion';
import { OfferReel, type OfferProps } from './OfferReel';

export const FPS = 30;

/** Shown in the studio. render.mjs replaces it with a file from social/reels */
const sample: OfferProps = {
  hook: ['Naay bata', 'sa balay?'],
  word: 'Libre',
  offer: 'ang bakuna sa bata',
  day: 'Matag Miyerkules',
  hours: '8:00 AM–4:00 PM',
  note: 'Gawas sa holiday',
  where: ['Adto sa inyong', 'health center.'],
  bring: ['Dad-a ang ECCD card.', 'Wala pa? Pangayo didto.'],
  end: ['Basaha ang', 'kompletong giya'],
};

export const Root = () => (
  <Composition
    id="offer"
    component={OfferReel}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={15 * FPS}
    defaultProps={sample}
  />
);
