import type { ReactNode } from 'react';
import {
  AbsoluteFill,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import { C, LEFT, SITE } from './brand';

/** The eight-rayed sun from the flag, turning slowly */
const FlagSun = ({ color, opacity }: { color: string; opacity: number }) => {
  // Counts through the whole reel, so the sun doesn't jump between scenes
  const frame = useCurrentFrame();
  const point = (r: number, a: number) =>
    `${(300 + r * Math.cos(a)).toFixed(1)},${(300 + r * Math.sin(a)).toFixed(1)}`;
  return (
    <svg
      viewBox="0 0 600 600"
      width="820"
      height="820"
      fill={color}
      style={{
        position: 'absolute',
        right: -250,
        top: 60,
        opacity,
        transform: `rotate(${frame * 0.12}deg)`,
      }}
    >
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i * Math.PI) / 4;
        return (
          <polygon
            key={i}
            points={`${point(300, a)} ${point(130, a + 0.2)} ${point(130, a - 0.2)}`}
          />
        );
      })}
      <circle cx="300" cy="300" r="115" />
    </svg>
  );
};

/** Background, sun, logo and yellow bar: on screen from first to last frame */
export const Frame = ({
  light,
  children,
}: {
  light: boolean;
  children: ReactNode;
}) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill
      style={{
        fontFamily: 'Arimo',
        color: light ? C.primary800 : C.white,
        background: light
          ? C.white
          : `linear-gradient(150deg, ${C.primary600} 0%, ${C.primary700} 100%)`,
      }}
    >
      {light && <div style={{ height: 24, backgroundColor: C.primary600 }} />}
      <FlagSun
        color={light ? C.primary500 : C.white}
        opacity={light ? 0.07 : 0.12}
      />
      <div
        style={{
          position: 'absolute',
          left: LEFT,
          top: 250,
          display: 'flex',
          alignItems: 'center',
          gap: 22,
          fontSize: 44,
          fontWeight: 700,
        }}
      >
        <Img
          src={staticFile(light ? 'logo.svg' : 'logo-white.svg')}
          style={{ height: 96 }}
        />
        BetterLapuLapu
      </div>
      {children}
      <div
        style={{
          position: 'absolute',
          left: LEFT,
          top: 1482,
          display: 'flex',
          alignItems: 'center',
          gap: 24,
          fontSize: 38,
        }}
      >
        <div
          style={{
            // The bar grows with the reel, like a progress bar
            width: interpolate(frame, [0, 449], [110, 330]),
            height: 10,
            backgroundColor: C.sun,
          }}
        />
        {SITE}
      </div>
    </AbsoluteFill>
  );
};
