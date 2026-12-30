import type { CSSProperties, ReactNode } from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import './fonts';
import { Frame } from './Frame';
import { C, LEFT, SITE } from './brand';

/**
 * Something the city offers, in the BetterLapuLapu look: hook, the offer with
 * its main word painted on, where to go, where to read more. 15 seconds.
 */
export type OfferProps = {
  hook: string[];
  word: string;
  offer: string;
  day: string;
  hours: string;
  note: string;
  where: string[];
  bring: string[];
  end: string[];
  /** A file in public/music, from Meta's Sound Collection */
  music?: string;
};

const clamp = {
  extrapolateLeft: 'clamp',
  extrapolateRight: 'clamp',
} as const;

const At = ({
  top,
  children,
  style,
}: {
  top: number;
  children: ReactNode;
  style?: CSSProperties;
}) => (
  <div
    style={{
      position: 'absolute',
      left: LEFT,
      top,
      whiteSpace: 'nowrap',
      fontWeight: 700,
      lineHeight: 1.12,
      ...style,
    }}
  >
    {children}
  </div>
);

/** Slides up into place, from the given frame */
const Rise = ({ at, children }: { at: number; children: ReactNode }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({
    frame: frame - at,
    fps,
    config: { damping: 16, stiffness: 170, mass: 0.7 },
  });
  return (
    <div
      style={{
        opacity: interpolate(frame, [at, at + 5], [0, 1], clamp),
        transform: `translateY(${(1 - s) * 70}px)`,
      }}
    >
      {children}
    </div>
  );
};

const Pill = ({ size, children }: { size: number; children: ReactNode }) => (
  <span
    style={{
      display: 'inline-block',
      padding: `${size * 0.3}px ${size * 0.5}px`,
      borderRadius: 20,
      backgroundColor: C.sun,
      color: C.primary900,
      fontSize: size,
    }}
  >
    {children}
  </span>
);

const Brush = ({ x, y, tilt }: { x: number; y: number; tilt: number }) => (
  <svg
    width="200"
    height="520"
    viewBox="-100 0 200 520"
    style={{
      position: 'absolute',
      left: x - 100,
      top: y,
      transform: `rotate(${tilt}deg)`,
      transformOrigin: '100px 0',
    }}
  >
    <path d="M-40 118C-46 60-26 24 0 0C26 24 46 60 40 118Z" fill={C.sun} />
    <path d="M-42 92H42V150H-42Z" fill={C.primary900} />
    <rect x="-46" y="144" width="92" height="74" rx="6" fill={C.primary100} />
    <path
      d="M-34 218H34C38 300 22 360 20 470Q18 512 0 512T-20 470C-22 360-38 300-34 218Z"
      fill={C.white}
    />
  </svg>
);

const Hook = ({ hook }: OfferProps) => (
  <At top={690} style={{ fontSize: 176, letterSpacing: -4 }}>
    {/* The first line is there on frame 0, so nobody meets a blank */}
    {hook.map((line, i) =>
      i === 0 ? (
        <div key={line}>{line}</div>
      ) : (
        <Rise key={line} at={i * 9}>
          {line}
        </Rise>
      )
    )}
  </At>
);

const PAINT = 54;

const Offer = ({ word, offer, day, hours, note }: OfferProps) => {
  const frame = useCurrentFrame();
  const size = Math.min(400, Math.floor(880 / (word.length * 0.5)));
  const boxWidth = word.length * size * 0.5;
  const progress = interpolate(frame, [0, PAINT], [0, 1], clamp);
  const leave = interpolate(frame, [PAINT, PAINT + 14], [0, 1], {
    ...clamp,
    easing: Easing.in(Easing.cubic),
  });
  const stroke = (frame / (PAINT / word.length)) * Math.PI * 2;
  return (
    <>
      <At top={450} style={{ fontSize: size, letterSpacing: -8, color: C.sun }}>
        <span
          style={{
            display: 'inline-block',
            paddingRight: 24,
            clipPath: `inset(0 ${(1 - progress) * 100}% 0 0)`,
          }}
        >
          {word}
        </span>
      </At>
      <At top={890} style={{ fontSize: 96, letterSpacing: -2 }}>
        <Rise at={PAINT + 8}>{offer}</Rise>
      </At>
      <At top={1050}>
        <Rise at={PAINT + 34}>
          <Pill size={98}>{day}</Pill>
        </Rise>
      </At>
      <At top={1258} style={{ fontSize: 78 }}>
        <Rise at={PAINT + 50}>{hours}</Rise>
      </At>
      <At
        top={1362}
        style={{ fontSize: 44, fontWeight: 400, color: C.primary50 }}
      >
        <Rise at={PAINT + 56}>{note}</Rise>
      </At>
      <Brush
        x={LEFT + progress * boxWidth + leave * 700}
        y={650 + Math.sin(stroke) * 130 + leave * 500}
        tilt={-24 + Math.cos(stroke) * 9}
      />
    </>
  );
};

/** A plain health centre front, drawn for this reel */
const HealthCenter = () => (
  <svg width="760" height="500" viewBox="40 36 740 482">
    <rect x="40" y="500" width="740" height="14" rx="7" fill={C.sun} />
    <rect x="90" y="190" width="640" height="312" fill={C.primary50} />
    <path d="M50 200L410 40L770 200Z" fill={C.primary600} />
    <circle cx="410" cy="136" r="46" fill={C.white} />
    <path
      d="M396 106H424V122H440V150H424V166H396V150H380V122H396Z"
      fill={C.primary600}
    />
    <rect x="338" y="312" width="144" height="190" fill={C.primary800} />
    <path d="M410 312V502" stroke={C.white} strokeWidth="6" />
    <g fill={C.white} stroke={C.primary600} strokeWidth="10">
      <rect x="146" y="280" width="130" height="118" />
      <rect x="544" y="280" width="130" height="118" />
    </g>
    <path d="M211 280V398M609 280V398" stroke={C.primary600} strokeWidth="8" />
  </svg>
);

const Where = ({ where, bring }: OfferProps) => (
  <>
    <At top={430} style={{ fontSize: 122, letterSpacing: -3 }}>
      {where.map(line => (
        <div key={line}>{line}</div>
      ))}
    </At>
    <At top={745}>
      <Rise at={4}>
        <HealthCenter />
      </Rise>
    </At>
    {bring.map((line, i) => (
      <At key={line} top={1284 + i * 92} style={{ fontSize: 58 }}>
        <Rise at={24 + i * 12}>{line}</Rise>
      </At>
    ))}
  </>
);

const End = ({ end }: OfferProps) => (
  <>
    <At top={620} style={{ fontSize: 116, letterSpacing: -3 }}>
      {end.map(line => (
        <div key={line}>{line}</div>
      ))}
    </At>
    <At top={940}>
      <Rise at={6}>
        <Pill size={84}>{SITE}</Pill>
      </Rise>
    </At>
    <At
      top={1180}
      style={{
        fontSize: 42,
        fontWeight: 400,
        lineHeight: 1.4,
        color: C.primary50,
      }}
    >
      <div>Community project,</div>
      <div>dili opisyal nga website sa city government.</div>
    </At>
  </>
);

/** When each scene starts, in frames */
const OFFER = 58;
const WHERE = 264;
const END = 374;

export const OfferReel = (props: OfferProps) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      {props.music && (
        <Audio
          src={staticFile(`music/${props.music}`)}
          volume={f => interpolate(f, [420, 449], [0.8, 0], clamp)}
        />
      )}
      <Frame light={frame >= WHERE && frame < END}>
        <Sequence durationInFrames={OFFER}>
          <Hook {...props} />
        </Sequence>
        <Sequence from={OFFER} durationInFrames={WHERE - OFFER}>
          <Offer {...props} />
        </Sequence>
        <Sequence from={WHERE} durationInFrames={END - WHERE}>
          <Where {...props} />
        </Sequence>
        <Sequence from={END}>
          <End {...props} />
        </Sequence>
      </Frame>
    </AbsoluteFill>
  );
};
