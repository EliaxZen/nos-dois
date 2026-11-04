import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { repeatLabel } from '../lib/options';
import { colors, font, people, personColor, shadow } from '../theme';
import { FloatBreath, HeartLoader, PressableScale, PulseDot } from './motion';

function breakLong(text) {
  return String(text || '').replace(/([/?&=])/g, '$1\u200B');
}

export function Avatar({ personId, size = 42 }) {
  const person = people[personId] || { initial: 'N', color: colors.rose };
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: person.color,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: colors.white,
      }}
    >
      <Text style={{ color: colors.white, fontWeight: '700', fontFamily: font, fontSize: size * 0.42 }}>{person.initial}</Text>
    </View>
  );
}

export function CoupleAvatars({ size = 44 }) {
  const heart = Math.max(16, Math.round(size * 0.42));
  return (
    <FloatBreath>
      <View style={styles.couple}>
        <Avatar personId="elias" size={size} />
        <View style={{ marginLeft: -12 }}>
          <Avatar personId="erica" size={size} />
        </View>
        <View
          style={[
            styles.heartBadge,
            {
              width: heart,
              height: heart,
              borderRadius: heart / 2,
              left: size - heart / 2 - 6,
              bottom: -2,
            },
          ]}
        >
          <Ionicons name="heart" size={Math.max(8, heart - 7)} color={colors.white} />
        </View>
      </View>
    </FloatBreath>
  );
}

export function Chip({ label, active, onPress, color = colors.teal, full }) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        active && { backgroundColor: color, borderColor: color },
      ]}
    >
      <Text style={[styles.chipText, active && styles.chipTextOn]} numberOfLines={2}>
        {label}
      </Text>
    </Pressable>
  );
}

export function ChipRow({ children, style }) {
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <View style={[styles.chipRow, style]}>
      {items.map((child, index) => (
        <View
          key={child.key || index}
          style={child.props && child.props.full ? styles.chipCellFull : styles.chipCell}
        >
          {child}
        </View>
      ))}
    </View>
  );
}

export function SectionTitle({ title, count }) {
  return (
    <View style={styles.sectionRow}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {count != null ? (
        <View style={styles.sectionBadge}>
          <Text style={styles.sectionCount}>{count}</Text>
        </View>
      ) : null}
    </View>
  );
}

export function SettingBlock({ icon, title, text, children }) {
  return (
    <View style={styles.setting}>
      <View style={styles.settingHead}>
        {icon ? (
          <View style={styles.settingIcon}>
            <Ionicons name={icon} size={16} color={colors.teal} />
          </View>
        ) : null}
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.settingTitle}>{title}</Text>
          {text ? <Text style={styles.settingText}>{breakLong(text)}</Text> : null}
        </View>
      </View>
      {children}
    </View>
  );
}

export function Button({ label, onPress, variant = 'primary', loading, icon }) {
  const bg = variant === 'primary' ? colors.rose : variant === 'teal' ? colors.teal : colors.card;
  const fg = variant === 'ghost' ? colors.muted : colors.white;
  const [hold, setHold] = useState(false);

  useEffect(() => {
    if (loading) {
      setHold(true);
      return undefined;
    }
    const timer = setTimeout(() => setHold(false), 500);
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [loading]);

  const busy = !!(loading || hold);

  return (
    <PressableScale
      onPress={onPress}
      disabled={busy}
      center
      style={[
        styles.button,
        { backgroundColor: bg },
        variant === 'ghost' && styles.ghost,
        variant === 'outline' && styles.outline,
      ]}
    >
      <View style={styles.buttonRow}>
        {busy ? (
          <HeartLoader size={13} color={variant === 'outline' ? colors.teal : fg} mono />
        ) : icon ? (
          <Ionicons name={icon} size={18} color={variant === 'outline' ? colors.teal : fg} />
        ) : null}
        <Text
          style={[styles.buttonText, variant === 'outline' && { color: colors.teal }, variant === 'ghost' && { color: colors.muted }]}
          numberOfLines={2}
        >
          {label}
        </Text>
      </View>
    </PressableScale>
  );
}

export function StatusPill({ synced, code }) {
  return (
    <View style={[styles.pill, { backgroundColor: synced ? '#E4F2EF' : '#FFF4D6' }]}>
      <PulseDot color={synced ? colors.teal : colors.gold} />
      <Text style={[styles.pillText, { color: synced ? colors.teal : '#7A5B14' }]} numberOfLines={1}>
        {synced ? `juntos · ${code}` : `sem internet · ${code}`}
      </Text>
    </View>
  );
}

export function EmptyState({ icon = 'heart-outline', title, text }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyArt}>
        <View style={[styles.emptyBlob, { backgroundColor: colors.lilacSoft, left: 0 }]} />
        <View style={[styles.emptyBlob, { backgroundColor: colors.blush, left: 18 }]} />
        <View style={styles.emptyIcon}>
          <Ionicons name={icon} size={20} color={colors.rose} />
        </View>
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyText}>{text}</Text>
    </View>
  );
}

export function EventCard({ item, onPress }) {
  if (!item) return null;
  const whoId = item.forWho === 'ambos' ? item.createdBy : item.forWho;
  const accent = personColor(whoId);
  return (
    <PressableScale onPress={onPress} style={[styles.card, shadow.card]}>
      <View style={styles.cardInner}>
      <View style={[styles.accent, { backgroundColor: accent }]} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={styles.cardTop}>
          <Text style={styles.cardTitle} numberOfLines={2}>{item.title}</Text>
          {item.time ? (
            <View style={styles.timePill}>
              <Ionicons name="time-outline" size={12} color={colors.teal} />
              <Text style={styles.timeText}>{item.time}</Text>
            </View>
          ) : null}
        </View>
        <View style={styles.metaRow}>
          {item.forWho === 'ambos' ? (
            <View style={styles.miniCouple}>
              <Avatar personId="elias" size={18} />
              <View style={{ marginLeft: -7 }}>
                <Avatar personId="erica" size={18} />
              </View>
            </View>
          ) : (
            <Avatar personId={whoId} size={18} />
          )}
          <Text style={styles.meta} numberOfLines={2}>
            {item.forWho === 'ambos' ? 'Nós dois' : people[item.forWho]?.name || 'Nós dois'}
            {item.notifyDayBefore || item.notifyOnDay || item.notifyTwoDaysBefore || item.notifyAtTime ? ' · lembrete' : ''}
            {repeatLabel(item) ? ` · ${repeatLabel(item)}` : ''}
          </Text>
        </View>
        {item.notes ? <Text style={styles.notes} numberOfLines={2}>{item.notes}</Text> : null}
      </View>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  couple: { flexDirection: 'row', alignItems: 'center', position: 'relative' },
  heartBadge: {
    position: 'absolute',
    backgroundColor: colors.rose,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.white,
  },
  miniCouple: { flexDirection: 'row', alignItems: 'center' },
  sectionRow: {
    marginTop: 24,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectionTitle: { fontWeight: '700', color: colors.ink, fontSize: 17, fontFamily: font, flex: 1, letterSpacing: -0.2 },
  sectionBadge: {
    backgroundColor: colors.peach,
    borderRadius: 999,
    minWidth: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  sectionCount: { color: colors.roseDark, fontWeight: '700', fontSize: 12, fontFamily: font },
  setting: {
    marginTop: 14,
    backgroundColor: colors.card,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    width: '100%',
    maxWidth: '100%',
  },
  settingHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  settingIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingTitle: { fontWeight: '700', color: colors.ink, fontFamily: font, fontSize: 16, flexShrink: 1 },
  settingText: { color: colors.muted, lineHeight: 20, fontFamily: font, marginTop: 2, flexShrink: 1 },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: '100%',
    maxWidth: '100%',
  },
  chipCell: {
    width: '50%',
    padding: 4,
  },
  chipCellFull: {
    width: '100%',
    padding: 4,
  },
  chip: {
    backgroundColor: colors.soft,
    borderRadius: 16,
    paddingHorizontal: 8,
    paddingVertical: 9,
    minHeight: 40,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  chipText: {
    color: colors.ink,
    fontWeight: '700',
    fontSize: 12,
    lineHeight: 16,
    fontFamily: font,
    textAlign: 'center',
    flexShrink: 1,
    width: '100%',
  },
  chipTextOn: { color: colors.white },
  button: {
    minHeight: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  buttonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 52,
    paddingHorizontal: 4,
    maxWidth: '100%',
  },
  buttonText: {
    color: colors.white,
    fontWeight: '700',
    fontSize: 16,
    fontFamily: font,
    flexShrink: 1,
    textAlign: 'center',
  },
  ghost: { backgroundColor: 'transparent' },
  outline: {
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.teal,
  },
  pill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 6,
    maxWidth: '100%',
    flexShrink: 1,
  },
  pillText: { fontWeight: '700', fontSize: 12, flexShrink: 1, fontFamily: font },
  empty: {
    backgroundColor: colors.card,
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'flex-start',
    gap: 6,
  },
  emptyArt: {
    width: 56,
    height: 36,
    marginBottom: 4,
    justifyContent: 'center',
  },
  emptyBlob: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderRadius: 16,
    top: 2,
  },
  emptyIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
    zIndex: 1,
  },
  emptyTitle: { fontWeight: '700', color: colors.ink, fontSize: 16, fontFamily: font },
  emptyText: { color: colors.muted, lineHeight: 20, fontFamily: font },
  card: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardInner: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  accent: { width: 4, borderRadius: 99 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  cardTitle: { flex: 1, minWidth: 0, fontSize: 16, fontWeight: '700', color: colors.ink, fontFamily: font },
  timePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.soft,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
    flexShrink: 0,
  },
  timeText: { color: colors.teal, fontWeight: '700', fontSize: 12, fontFamily: font },
  metaRow: { marginTop: 8, flexDirection: 'row', alignItems: 'center', gap: 6 },
  meta: { color: colors.muted, fontFamily: font, flex: 1, minWidth: 0, flexShrink: 1 },
  notes: { marginTop: 6, color: colors.ink, fontFamily: font, lineHeight: 20, flexShrink: 1 },
});
