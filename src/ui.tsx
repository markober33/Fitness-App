import { createContext, useContext, useState, type ReactNode } from 'react';
import {
  View,
  Text,
  Pressable,
  Modal,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TextInput,
  useWindowDimensions,
  type TextInputProps,
  type TextProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X, type LucideIcon } from 'lucide-react-native';

export const light = {
  bg: '#f6f7f5',
  card: '#ffffff',
  ink: '#161913',
  muted: '#676c65',
  line: '#e3e6df',
  soft: '#f1f3ee',
  lime: '#c0f65a',
  accent: '#486710',
  danger: '#b63136',
  orange: '#e36c28',
  blue: '#367bd6',
  purple: '#8359d4',
  dark: false,
};
export const dark = {
  ...light,
  bg: '#111310',
  card: '#1b1e1a',
  ink: '#f6f8f2',
  muted: '#a8aea3',
  line: '#33382f',
  soft: '#292d26',
  accent: '#c0f65a',
  danger: '#ff8588',
  orange: '#ffa364',
  blue: '#85b8ff',
  purple: '#b099ff',
  dark: true,
};
export const Theme = createContext(light);
export const useTheme = () => useContext(Theme);
export const useWide = () => useWindowDimensions().width >= 840;
export const fonts = {
  400: 'InterRegular',
  500: 'InterMedium',
  600: 'InterSemi',
  700: 'InterBold',
  800: 'InterExtra',
};
type Weight = keyof typeof fonts;
export function Txt({
  size = 14,
  weight = 400,
  color,
  style,
  ...props
}: TextProps & { size?: number; weight?: Weight; color?: string }) {
  const t = useTheme();
  return (
    <Text
      {...props}
      style={[
        {
          color: color ?? t.ink,
          fontSize: size,
          fontFamily: fonts[weight],
          letterSpacing: size >= 22 ? -size * 0.04 : -0.15,
          lineHeight: Math.ceil(size * (size >= 22 ? 1.18 : 1.4)),
          fontVariant: ['tabular-nums'],
        },
        style,
      ]}
    />
  );
}
type Box = { children?: ReactNode; style?: StyleProp<ViewStyle>; gap?: number };
export function Stack({ style, children, gap = 12 }: Box) {
  return <View style={[{ gap, minWidth: 0 }, style]}>{children}</View>;
}
export function Row({ style, children, gap = 10, wrap = false }: Box & { wrap?: boolean }) {
  return (
    <View
      style={[
        {
          gap,
          flexDirection: 'row',
          flexWrap: wrap ? 'wrap' : 'nowrap',
          alignItems: 'center',
          minWidth: 0,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
export function Card({ style, children, gap = 16 }: Box) {
  const t = useTheme();
  const width = useWindowDimensions().width;
  return (
    <Stack
      gap={gap}
      style={[
        {
          borderWidth: 1,
          borderColor: t.line,
          backgroundColor: t.card,
          borderRadius: 20,
          padding: width < 480 ? 17 : 22,
        },
        style,
      ]}
    >
      {children}
    </Stack>
  );
}
export function Heading({ title, subtitle }: { title: string; subtitle?: string }) {
  const t = useTheme();
  return (
    <Stack gap={4} style={{ flexShrink: 1 }}>
      <Txt weight={700} size={19} style={{ letterSpacing: -0.6 }}>
        {title}
      </Txt>
      {subtitle ? <Txt color={t.muted}>{subtitle}</Txt> : null}
    </Stack>
  );
}
export function Tap({
  onPress,
  label,
  children,
  style,
  disabled = false,
}: {
  onPress: () => void;
  label: string;
  children: ReactNode;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        style,
        {
          opacity: disabled ? 0.48 : pressed ? 0.73 : 1,
          transform: [{ scale: pressed ? 0.985 : 1 }],
        },
      ]}
    >
      {children}
    </Pressable>
  );
}
type Action = {
  label: string;
  onPress: () => void;
  icon?: LucideIcon;
  disabled?: boolean;
  small?: boolean;
  style?: StyleProp<ViewStyle>;
};
export function Button({
  label,
  onPress,
  icon: Icon,
  disabled,
  small,
  variant = 'primary',
  style,
}: Action & { variant?: 'primary' | 'lime' | 'soft' | 'outline' | 'danger' | 'ghost' }) {
  const t = useTheme();
  const [backgroundColor, color] = {
    primary: [t.ink, t.card],
    lime: [t.lime, light.ink],
    soft: [t.soft, t.ink],
    outline: ['transparent', t.ink],
    danger: [t.danger, t.dark ? light.ink : '#fff'],
    ghost: ['transparent', t.ink],
  }[variant];
  return (
    <Tap
      label={label}
      disabled={disabled}
      onPress={onPress}
      style={[
        {
          backgroundColor,
          flexDirection: 'row',
          gap: 7,
          borderRadius: 99,
          alignItems: 'center',
          justifyContent: 'center',
          maxWidth: '100%',
          minHeight: small ? 37 : 46,
          paddingHorizontal: small ? 13 : 19,
          paddingVertical: small ? 7 : 10,
          borderWidth: variant === 'outline' ? 1 : 0,
          borderColor: t.line,
        },
        style,
      ]}
    >
      {Icon && <Icon size={small ? 16 : 19} color={color} strokeWidth={2.15} />}
      <Txt
        size={small ? 13 : 14}
        weight={600}
        color={color}
        style={{ textAlign: 'center', flexShrink: 1 }}
      >
        {label}
      </Txt>
    </Tap>
  );
}
export function IconButton({
  icon: Icon,
  label,
  onPress,
  disabled,
  style,
  color,
}: Action & { icon: LucideIcon; color?: string }) {
  const t = useTheme();
  return (
    <Tap
      label={label}
      disabled={disabled}
      onPress={onPress}
      style={[
        {
          height: 42,
          width: 42,
          borderRadius: 24,
          backgroundColor: t.soft,
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
    >
      <Icon size={20} color={color ?? t.ink} strokeWidth={1.9} />
    </Tap>
  );
}
export function Chip({
  label,
  selected,
  onPress,
  disabled,
  icon: Icon,
}: Action & { selected?: boolean }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: selected ? t.lime : pressed ? t.soft : t.card,
        paddingHorizontal: 13,
        paddingVertical: 9,
        borderRadius: 22,
        borderWidth: 1,
        borderColor: selected ? t.lime : t.line,
        opacity: disabled ? 0.45 : 1,
        maxWidth: '100%',
      })}
    >
      {Icon && <Icon color={selected ? light.ink : t.ink} size={16} />}
      <Txt
        style={{ flexShrink: 1 }}
        size={13}
        weight={selected ? 600 : 500}
        color={selected ? light.ink : t.ink}
      >
        {label}
      </Txt>
    </Pressable>
  );
}
export function Field({
  label,
  style,
  onBlur,
  onFocus,
  ...props
}: TextInputProps & { label?: string }) {
  const t = useTheme();
  const [focus, setFocus] = useState(false);
  return (
    <Stack gap={6} style={{ flexShrink: 1 }}>
      {label && (
        <Txt size={13} weight={600}>
          {label}
        </Txt>
      )}
      <TextInput
        accessibilityLabel={label ?? props.placeholder}
        placeholderTextColor={t.muted}
        {...props}
        onFocus={(e) => {
          setFocus(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocus(false);
          onBlur?.(e);
        }}
        style={[
          {
            borderWidth: 1,
            borderColor: focus ? t.accent : t.line,
            padding: 12,
            borderRadius: 12,
            fontSize: 16,
            fontFamily: fonts[400],
            color: t.ink,
            minHeight: props.multiline ? 84 : 46,
            backgroundColor: t.bg,
            textAlignVertical: props.multiline ? 'top' : 'center',
            minWidth: 0,
          },
          style,
        ]}
      />
    </Stack>
  );
}
export function Sheet({
  title,
  visible,
  onClose,
  children,
}: {
  title: string;
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const t = useTheme();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  if (!visible) return null;
  return (
    <Modal animationType="fade" transparent visible statusBarTranslucent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: width < 620 ? 'flex-end' : 'center',
          backgroundColor: 'rgba(9,13,8,.52)',
        }}
      >
        <Pressable
          accessibilityLabel="Dismiss dialog"
          onPress={onClose}
          style={{ position: 'absolute', inset: 0 }}
        />
        <View
          style={{
            backgroundColor: t.card,
            width: '100%',
            maxWidth: 570,
            maxHeight: height - insets.top - 32,
            borderRadius: 24,
            borderBottomLeftRadius: width < 620 ? 0 : 24,
            borderBottomRightRadius: width < 620 ? 0 : 24,
            overflow: 'hidden',
          }}
        >
          <Row
            style={{
              paddingHorizontal: 20,
              paddingTop: 18,
              paddingBottom: 13,
              justifyContent: 'space-between',
            }}
          >
            <Txt size={22} weight={700} style={{ flexShrink: 1 }}>
              {title}
            </Txt>
            <IconButton label="Close" icon={X} onPress={onClose} />
          </Row>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              padding: 20,
              paddingTop: 6,
              paddingBottom: Math.max(26, insets.bottom + 16),
              gap: 16,
            }}
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
