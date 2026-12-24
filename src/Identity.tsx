import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme, light, Row, Txt } from './ui';
import { brand } from './model';
import { useApp } from './context';
export function Logo({ compact = false }: { compact?: boolean }) {
  const t = useTheme();
  return (
    <Row gap={9}>
      <View
        style={{
          width: compact ? 33 : 37,
          height: compact ? 33 : 37,
          borderRadius: 11,
          backgroundColor: t.lime,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Svg width="94%" height="94%" viewBox="0 0 100 100">
          <Path d="M30 21H87L79 37H22ZM20 43H69L61 59H41L31 79H12Z" fill={light.ink} />
        </Svg>
      </View>
      {!compact && (
        <Txt size={24} weight={800} style={{ letterSpacing: -1.15 }}>
          {brand}
        </Txt>
      )}
    </Row>
  );
}
export function Avatar({ size = 39 }: { size?: number }) {
  const t = useTheme();
  const {
    state: { profile },
  } = useApp();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size,
        backgroundColor: t.dark ? '#384332' : '#e1e9d6',
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <Txt weight={700} size={size * 0.35}>
        {profile.name
          .split(/\s+/)
          .slice(0, 2)
          .map((x) => x[0])
          .join('')
          .toUpperCase()}
      </Txt>
    </View>
  );
}
