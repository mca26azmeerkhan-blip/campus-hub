import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from './Icons';
import { colors, fonts, radius, shadow, type } from '../theme';

const logo = require('../../assets/gnims-logo.png');
const webPress = Platform.OS === 'web' ? { cursor: 'pointer' } : null;

export function Logo({ height = 32, align = 'flex-start' }) {
  const width = Math.round(height * (160 / 136));
  const pad = Math.max(4, Math.round(height * 0.14));
  return (
    <View style={[styles.logoPad, { padding: pad, alignSelf: align }]}>
      <Image source={logo} style={{ width, height }} resizeMode="contain" accessibilityLabel="GNIMS" />
    </View>
  );
}

export function Screen({ children, footer, footerBare, scroll = true }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.screen}>
      {scroll ? (
        <ScrollView
          style={styles.flex}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: footer ? 24 : Math.max(insets.bottom, 16) + 16 }]}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        <View style={styles.flex}>{children}</View>
      )}
      {footerBare}
      {footer ? (
        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>{footer}</View>
      ) : null}
    </View>
  );
}

export function Stripes({ height = 12 }) {
  return (
    <View style={{ flexDirection: 'row', height, borderTopWidth: 2, borderColor: colors.text }}>
      {[colors.primary, colors.orange, colors.yellow, colors.success].map((color) => (
        <View key={color} style={{ flex: 1, backgroundColor: color }} />
      ))}
    </View>
  );
}

export function AppHeader({ title, onBack, right, showLogo = false }) {
  return (
    <View style={styles.header}>
      {onBack ? (
        <Pressable onPress={onBack} style={[styles.backBtn, webPress]} accessibilityRole="button" accessibilityLabel="Back">
          <Icon name="chevronLeft" size={22} color={colors.text} />
        </Pressable>
      ) : showLogo ? (
        <Logo height={28} />
      ) : null}
      <Text style={[styles.headerTitle, !onBack && !showLogo && { fontSize: 28 }]} numberOfLines={1}>
        {title}
      </Text>
      {right}
    </View>
  );
}

export function Heading({ children, size = 28 }) {
  return <Text style={[styles.heading, { fontSize: size, lineHeight: size + 6 }]}>{children}</Text>;
}

export function Body({ children, muted = false, style }) {
  return <Text style={[styles.body, muted && styles.muted, style]}>{children}</Text>;
}

export function Button({ label, onPress, variant = 'primary', disabled = false, icon, style }) {
  const light = variant === 'primary' || variant === 'success';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        variant === 'primary' && styles.buttonPrimary,
        (variant === 'secondary' || variant === 'danger') && styles.buttonSecondary,
        variant === 'success' && styles.buttonSuccess,
        variant === 'yellow' && styles.buttonYellow,
        variant === 'dashed' && styles.buttonDashed,
        variant === 'ghost' && styles.buttonGhost,
        pressed && !disabled && variant === 'primary' && styles.buttonPressed,
        pressed && !disabled && variant !== 'primary' && styles.buttonPressedSoft,
        disabled && styles.buttonDisabled,
        webPress,
        style,
      ]}
    >
      {icon ? <Icon name={icon} size={18} color={light && !disabled ? '#FFFFFF' : disabled ? colors.muted : colors.primary} /> : null}
      <Text
        style={[
          styles.buttonLabel,
          light ? styles.buttonLabelLight : styles.buttonLabelDark,
          variant === 'danger' && { color: colors.primary },
          variant === 'ghost' && { color: colors.primary },
          disabled && styles.buttonLabelDisabled,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function TextLink({ label, onPress }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="link" style={webPress} hitSlop={8}>
      <Text style={styles.link}>{label}</Text>
    </Pressable>
  );
}

export function Field({ label, value, onChangeText, placeholder, secure = false, revealed = false, onToggleSecure, helper, error, style, icon, keyboardType = 'default', autoCapitalize = 'sentences', multiline = false }) {
  return (
    <View style={[styles.fieldWrap, style]}>
      {label ? <Text style={styles.fieldLabel}>{label}</Text> : null}
      <View style={[styles.field, multiline && styles.fieldMulti, error && styles.fieldError]}>
        {icon ? <Icon name={icon} size={20} color={colors.text} /> : null}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#8A847A"
          secureTextEntry={secure && !revealed}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoCorrect={false}
          multiline={multiline}
          selectionColor={colors.primary}
          style={[styles.input, multiline && styles.inputMulti, Platform.OS === 'web' && { outlineStyle: 'none' }]}
        />
        {secure ? (
          <Pressable onPress={onToggleSecure} style={webPress} accessibilityRole="button" accessibilityLabel={revealed ? 'Hide password' : 'Show password'}>
            <Icon name={revealed ? 'eyeOff' : 'eye'} size={20} color={colors.muted} />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <View style={styles.helperRow}>
          <Icon name="alert" size={14} color={colors.error} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : helper ? (
        <Text style={styles.helper}>{helper}</Text>
      ) : null}
    </View>
  );
}

export function Segment({ options, value, onChange }) {
  return (
    <View style={styles.segment}>
      {options.map((option) => {
        const selected = option === value;
        return (
          <Pressable
            key={option}
            onPress={() => onChange(option)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            style={[styles.segmentItem, selected && styles.segmentOn, webPress]}
          >
            <Text style={[styles.segmentLabel, selected && styles.segmentLabelOn]}>{option}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Chip({ label, selected = false, onPress, onRemove, tone, accent = colors.text }) {
  const tier = tone === 'Silver' || tone === 'Gold' || tone === 'Diamond';
  const palette = tier ? tierPalette(tone) : null;
  const content = (
    <View style={[styles.chip, selected && !tier && { backgroundColor: accent }, palette && { backgroundColor: palette.bg, borderWidth: selected ? 3 : 2 }]}>
      <Text style={[styles.chipLabel, selected && !tier && styles.chipLabelOn, palette && { color: palette.text }]}>{label}</Text>
      {onRemove ? <Icon name="x" size={14} color={palette ? palette.text : colors.text} /> : null}
    </View>
  );
  if (!onPress && !onRemove) return content;
  return (
    <Pressable onPress={onPress || onRemove} accessibilityRole="button" style={webPress}>
      {content}
    </Pressable>
  );
}

export function TierChip({ tier }) {
  return <Chip label={tier} tone={tier} />;
}

export function StatusBadge({ status }) {
  const meta = statusMeta(status);
  return (
    <View style={[styles.badge, { backgroundColor: meta.bg }]}>
      <Text style={[styles.badgeLabel, { color: meta.fg }]}>{meta.label}</Text>
    </View>
  );
}

const AVATAR_TINTS = [colors.yellow, colors.successBg, colors.errorBg, colors.peach, colors.orange];

export function Avatar({ name, photo, size = 44 }) {
  const words = (name || '?').split(' ').filter((part) => part && part !== 'Dr.' && part !== 'Prof.');
  const initials = words.slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  const tint = AVATAR_TINTS[[...(name || '?')].reduce((sum, c) => sum + c.charCodeAt(0), 0) % AVATAR_TINTS.length];
  const box = { width: size, height: size, borderRadius: Math.round(size * 0.26), borderWidth: 2, borderColor: colors.text };
  if (photo) return <Image source={{ uri: photo }} style={[box, { backgroundColor: colors.ivoryDeep }]} />;
  return (
    <View style={[styles.avatar, box, { backgroundColor: tint }]}>
      <Text style={[styles.avatarText, { fontSize: Math.round(size * 0.34) }]}>{initials}</Text>
    </View>
  );
}

export function Card({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function ProgressBar({ value }) {
  const width = `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%`;
  return (
    <View style={styles.track}>
      <View style={[styles.fill, { width }]} />
    </View>
  );
}

export function MetaRow({ icon, children }) {
  return (
    <View style={styles.metaRow}>
      <Icon name={icon} size={16} color={colors.muted} />
      <Text style={styles.metaText}>{children}</Text>
    </View>
  );
}

export function EmptyState({ title, body }) {
  return (
    <View style={styles.state}>
      <Icon name="clipboard" size={28} color={colors.muted} />
      <Text style={styles.stateTitle}>{title}</Text>
      {body ? <Text style={styles.stateBody}>{body}</Text> : null}
    </View>
  );
}

export function LoadingState({ title = 'Loading' }) {
  return (
    <View style={styles.state}>
      <Text style={styles.stateTitle}>{title}</Text>
      <View style={styles.skel} />
      <View style={[styles.skel, { width: '78%' }]} />
      <View style={[styles.skel, { width: '64%' }]} />
    </View>
  );
}

export function ErrorState({ title, body, onRetry }) {
  return (
    <View style={styles.state}>
      <Icon name="alert" size={28} color={colors.error} />
      <Text style={styles.stateTitle}>{title}</Text>
      <Text style={styles.stateBody}>{body}</Text>
      {onRetry ? <Button label="Try again" onPress={onRetry} variant="secondary" /> : null}
    </View>
  );
}

export function Banner({ tone = 'success', text, onClose }) {
  const error = tone === 'error';
  return (
    <View style={[styles.banner, { backgroundColor: error ? colors.errorBg : colors.successBg }]}>
      <Icon name={error ? 'alert' : 'check'} size={16} color={error ? colors.error : colors.success} />
      <Text style={[styles.bannerText, { color: error ? colors.error : colors.success }]}>{text}</Text>
      {onClose ? (
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Dismiss" style={webPress}>
          <Icon name="x" size={16} color={error ? colors.error : colors.success} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function TabBar({ tabs, value, onChange }) {
  const insets = useSafeAreaInsets();
  const items = tabs.map((tab) => {
    const selected = tab.id === value;
    const color = selected ? colors.text : colors.bg;
    return (
      <Pressable
        key={tab.id}
        onPress={() => onChange(tab.id)}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        style={[styles.tabItem, selected && styles.tabOn, webPress]}
      >
        <Icon name={tab.icon} size={20} color={color} />
        <Text style={[styles.tabLabel, { color }]} numberOfLines={1}>
          {tab.label}
        </Text>
      </Pressable>
    );
  });
  return (
    <View style={[styles.tabBar, { paddingBottom: Math.max(insets.bottom, 6) }]}>
      {items}
    </View>
  );
}

export function BellButton({ count, onPress }) {
  return (
    <Pressable onPress={onPress} style={[styles.iconBtn, webPress]} accessibilityRole="button" accessibilityLabel="Notifications">
      <Icon name="bell" size={22} color={colors.text} />
      {count > 0 ? (
        <View style={styles.bellBadge}>
          <Text style={styles.bellBadgeText}>{count > 9 ? '9+' : String(count)}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

function tierPalette(tier) {
  if (tier === 'Gold') return { bg: colors.goldBg, text: colors.goldText };
  if (tier === 'Diamond') return { bg: colors.diamondBg, text: colors.diamondText };
  return { bg: colors.silverBg, text: colors.silverText };
}

function statusMeta(status) {
  if (status === 'Live') return { fg: '#FFFFFF', bg: colors.success, label: status };
  if (status === 'Accepted') return { fg: colors.text, bg: colors.successBg, label: status };
  if (status === 'Proof sent') return { fg: colors.text, bg: colors.orange, label: status };
  if (status === 'Rejected') return { fg: colors.error, bg: colors.errorBg, label: status };
  return { fg: colors.text, bg: colors.warningBg, label: status || 'Pending' };
}

const styles = StyleSheet.create({
  tabOn: { backgroundColor: colors.yellow },
  buttonDashed: { backgroundColor: 'transparent', borderStyle: 'dashed' },
  buttonYellow: { backgroundColor: colors.yellow, ...shadow },
  buttonSuccess: { backgroundColor: colors.success, ...shadow },
  backBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: colors.yellow, borderWidth: 2, borderColor: colors.text },
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: colors.bg },
  scrollContent: { padding: 20, gap: 12 },
  footer: { paddingHorizontal: 20, paddingTop: 14, backgroundColor: colors.bg, borderTopWidth: 2, borderColor: colors.text, gap: 10 },
  logoPad: { backgroundColor: 'transparent' },
  header: { minHeight: 64, paddingHorizontal: 20, paddingTop: 8, flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerSide: { width: 88, minHeight: 44, justifyContent: 'center' },
  headerRight: { alignItems: 'flex-end' },
  headerTitle: { flex: 1, fontFamily: fonts.serif, fontSize: 22, color: colors.text },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: colors.yellow, borderWidth: 2, borderColor: colors.text },
  heading: { fontFamily: fonts.serif, color: colors.text },
  body: { fontFamily: fonts.body, fontSize: type.body, lineHeight: 22, color: colors.text },
  muted: { color: colors.muted },
  button: { minHeight: 52, borderRadius: 14, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, borderWidth: 2, borderColor: colors.text },
  buttonPrimary: { backgroundColor: colors.primary, ...shadow },
  buttonSecondary: { backgroundColor: colors.surface },
  buttonGhost: { backgroundColor: 'transparent', borderColor: 'transparent' },
  buttonPressed: { backgroundColor: colors.primaryPressed },
  buttonPressedSoft: { backgroundColor: colors.ivoryDeep },
  buttonDisabled: { backgroundColor: colors.disabled },
  buttonLabel: { fontFamily: fonts.semibold, fontSize: 16 },
  buttonLabelLight: { color: '#FFFFFF' },
  buttonLabelDark: { color: colors.text },
  buttonLabelDisabled: { color: '#F7F4EF' },
  link: { fontFamily: fonts.semibold, fontSize: 15, color: colors.primary, textAlign: 'center' },
  fieldWrap: { gap: 6 },
  fieldLabel: { fontFamily: fonts.semibold, fontSize: 13, color: colors.text },
  field: { minHeight: 52, borderRadius: 14, borderWidth: 2, borderColor: colors.text, backgroundColor: colors.surface, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 8 },
  fieldError: { borderColor: colors.error },
  fieldMulti: { alignItems: 'flex-start', minHeight: 96 },
  input: { flex: 1, minWidth: 0, fontFamily: fonts.body, fontSize: 16, color: colors.text, paddingVertical: 10 },
  inputMulti: { minHeight: 80, textAlignVertical: 'top' },
  helper: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.muted },
  helperRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  errorText: { fontFamily: fonts.medium, fontSize: 13, color: colors.error, flex: 1 },
  segment: { flexDirection: 'row', borderWidth: 2, borderColor: colors.text, borderRadius: 14, overflow: 'hidden', backgroundColor: colors.surface },
  segmentItem: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  segmentOn: { backgroundColor: colors.primary },
  segmentLabel: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  segmentLabelOn: { color: '#FFFFFF' },
  chip: { minHeight: 40, paddingHorizontal: 14, borderRadius: 999, borderWidth: 2, borderColor: colors.text, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipLabel: { fontFamily: fonts.medium, fontSize: 14, color: colors.text },
  chipLabelOn: { color: '#FFFFFF' },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, alignSelf: 'flex-start', borderWidth: 2, borderColor: colors.text },
  badgeLabel: { fontFamily: fonts.semibold, fontSize: 12 },
  avatar: { backgroundColor: colors.ivoryDeep, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
  avatarText: { fontFamily: fonts.serif, color: colors.text },
  card: { borderWidth: 2, borderColor: colors.text, borderRadius: 16, backgroundColor: colors.surface, padding: 14, gap: 8 },
  track: { height: 12, borderRadius: 6, backgroundColor: colors.surface, overflow: 'hidden', borderWidth: 2, borderColor: colors.text },
  fill: { height: 8, backgroundColor: colors.primary },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  metaText: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted, flex: 1 },
  state: { paddingVertical: 32, paddingHorizontal: 12, alignItems: 'center', gap: 8 },
  stateTitle: { fontFamily: fonts.serif, fontSize: 20, color: colors.text, textAlign: 'center' },
  stateBody: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.muted, textAlign: 'center' },
  skel: { height: 14, width: '92%', borderRadius: 6, backgroundColor: colors.ivoryDeep },
  banner: { borderRadius: 14, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 2, borderColor: colors.text },
  bannerText: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, flex: 1 },
  tabBar: { flexDirection: 'row', backgroundColor: colors.text, paddingTop: 8, paddingHorizontal: 8, flexShrink: 0 },
  tabItem: { flex: 1, minHeight: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center', gap: 2 },
  tabLabel: { fontFamily: fonts.medium, fontSize: 10.5 },
  bellBadge: { position: 'absolute', top: -6, right: -6, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  bellBadgeText: { color: '#FFFFFF', fontFamily: fonts.semibold, fontSize: 10 },
});

export function FilterRow({ options, value, onChange }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 2 }}>
      {options.map((option) => (
        <Chip key={option} label={option} selected={option === value} onPress={() => onChange(option)} />
      ))}
    </ScrollView>
  );
}
