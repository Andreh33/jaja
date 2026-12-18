import { ImageResponse } from 'next/og';
import { OG_SIZE } from '@/lib/og-image';
import { conversation } from './edition';
import { readEnvelope, timeline } from '@/components/shared/AudioPlayerArt';

export const alt = 'Agentes de IA con voz · Latech';
export const size = OG_SIZE;
export const contentType = 'image/png';

export default function Image() {
  const signal = timeline(readEnvelope(conversation.envelope), 109);
  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          padding: '72px 80px',
          height: '100%',
          width: '100%',
          background: '#080c12',
          color: '#f3f6fa',
        }}
      >
        <div style={{ display: 'flex', fontSize: 25, letterSpacing: 2, color: '#bccbdf' }}>
          LATECH · DEMO DE VOZ
        </div>
        <div style={{ display: 'flex', alignItems: 'center', height: 330, justifyContent: 'space-between' }}>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              fontSize: 100,
              fontWeight: 700,
              lineHeight: 1,
              letterSpacing: -5,
            }}
          >
            Agentes de IA
            <span style={{ color: '#52d9f5' }}>con voz.</span>
          </div>
          <div
            style={{
              display: 'flex',
              height: 300,
              width: 306,
              position: 'relative',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {Array.from({ length: 24 }, (_, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  position: 'absolute',
                  top: 34,
                  left: 22,
                  borderRadius: 96,
                  width: 262,
                  height: 232,
                  transform: 'rotate(' + i * 5 + 'deg) scale(' + (1 - i * 0.012) + ')',
                  border: '2px solid rgba(82,217,245,.56)',
                }}
              />
            ))}
            <svg width="70" height="70" viewBox="0 0 70 70">
              <path d="M19 7L63 35L19 63Z" fill="#f3f6fa" />
            </svg>
          </div>
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            width: '100%',
            height: 75,
            justifyContent: 'space-between',
          }}
        >
          {signal.map((level, i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                width: 5,
                height: 7 + level * level * 99,
                borderRadius: 3,
                background: i < 37 ? '#52d9f5' : '#687f94',
              }}
            />
          ))}
        </div>
        <div style={{ display: 'flex', fontSize: 25, marginTop: 22, color: '#cdd8ea' }}>
          Una mesa para cuatro · Escucha la llamada
        </div>
      </div>
    ),
    size,
  );
}
