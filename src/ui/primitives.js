import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { repeatLabel } from '../lib/options';
import { colors, font, people, radius, shadow, space, type } from '../theme';
import { HeartLoader, PressableScale, PulseDot, SettleIn } from './motion';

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
      <Text
        maxFontSizeMultiplier={1.2}
        style={{ color: colors.white, fontWeight: '700', fontFamily: font, fontSize: size * 0.42 }}
      >
        {person.initial}
      </Text>
    </View>
  );
}

export function CoupleAvatars({ size = 44 }) {
  const heart = Math.max(16, Math.round(size * 0.42));
  return (
    <SettleIn>
      <View
        style={[styles.couple, { paddingBottom: 4 }]}
        accessible
        accessibilityRole="image"
        accessibilityLabel="Elias e Érica"
      >
        <SettleIn delay={40}>
          <Avatar personId="elias" size={size} />
        </SettleIn>
        <SettleIn delay={90} style={{ marginLeft: -12 }}>
          <Avatar personId="erica" size={size} />
        </SettleIn>
        <SettleIn
          delay={180}
          style={[
            styles.heartBadge,
            {
              width: heart,
              height: heart,
              borderRadius: heart / 2,
              left: size - heart / 2 - 6,
              bottom: 0,
            },
          ]}
        >
          <Ionicons name="heart" size={Math.max(8, heart - 7)} color={colors.white} />
        </SettleIn>
      </View>
    </SettleIn>
  );
}

// `full` is read by ChipRow via child.props, not here.
export function Chip({ label, active, onPress, color = colors.teal, accessibilityHint }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={typeof label === 'string' ? label : undefined}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ selected: !!active }}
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

export function ChipRow({ children, style, columns }) {
  const items = React.Children.toArray(children).filter(Boolean);
  const cols = columns || (items.length === 3 ? 3 : 2);
  const cellStyle = { width: `${100 / cols}%`, padding: 4 };
  return (
    <View style={[styles.chipRow, style]}>
      {items.map((child, index) => (
        <View
          key={child.key || index}
          style={child.props && child.props.full ? styles.chipCellFull : cellStyle}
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
      <Text style={styles.sectionTitle} accessibilityRole="header" accessibilityLevel={2}>
        {title}
      </Text>
      {count != null ? (
        <View style={styles.sectionBadge} accessible accessibilityLabel={`${count} planos`}>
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
  const bg = variant === 'primary' ? colors.roseDark : variant === 'teal' ? colors.teal : colors.card;
  const fg = variant === 'ghost' ? colors.muted : colors.white;
  const busy = !!loading;

  return (
    <PressableScale
      onPress={onPress}
      disabled={busy}
      accessibilityLabel={label}
      accessibilityState={{ busy }}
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

export function StatusPill({ synced, code, presenceLabel }) {
  const live = presenceLabel || null;
  const partnerHere = !!(live && /agora/.test(live));
  const label = synced
    ? `Juntos, sincronizado, código ${code}${live ? `, ${live}` : ''}`
    : `Sem internet, código ${code}`;
  const bg = !synced ? colors.warnSoft : partnerHere ? colors.okSoft : colors.soft;
  const fg = !synced ? colors.warnInk : partnerHere ? colors.teal : colors.muted;
  const dot = !synced ? colors.gold : colors.teal;
  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={label}
      style={[styles.pill, { backgroundColor: bg }]}
    >
      <PulseDot color={dot} />
      <Text
        style={[styles.pillText, { color: fg }]}
        numberOfLines={1}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {synced ? (live ? live : `juntos · ${code}`) : `sem internet · ${code}`}
      </Text>
    </View>
  );
}

export function EmptyState({
  icon = 'cafe-outline',
  title,
  text,
  actionLabel,
  onAction,
  tone = 'day',
}) {
  const soft = tone === 'agenda' ? colors.mist : colors.soft;
  return (
    <View style={[styles.empty, { backgroundColor: soft }]}>
      <View style={[styles.emptyIconAlone, tone === 'agenda' && styles.emptyIconAgenda]}>
        <Ionicons name={icon} size={22} color={colors.roseDark} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyText}>{text}</Text>
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          accessibilityHint="Abre o formulário para combinar um plano"
          onPress={onAction}
          style={styles.emptyCta}
        >
          <Ionicons name="heart" size={14} color={colors.white} accessibilityElementsHidden />
          <Text style={styles.emptyCtaText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function EventCard({ item, onPress }) {
  if (!item) return null;
  const whoId = item.forWho === 'ambos' ? item.createdBy : item.forWho;
  const wash =
    item.forWho === 'ambos' ? colors.soft : whoId === 'elias' ? colors.lilacSoft : colors.blush;
  const whoLabel = item.forWho === 'ambos' ? 'Nós dois' : people[item.forWho]?.name || 'Nós dois';
  const a11y = [item.title, item.time, whoLabel].filter(Boolean).join(', ');
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={a11y}
      accessibilityHint="Abre para editar este plano"
      onPress={onPress}
      style={[styles.card, shadow.card, { backgroundColor: wash }]}
    >
      <View style={styles.cardInner}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={styles.cardTop}>
            <Text style={styles.cardTitle} numberOfLines={2}>
              {item.title}
            </Text>
            {item.time ? (
              <View style={styles.timePill}>
                <Ionicons name="time-outline" size={12} color={colors.teal} accessibilityElementsHidden />
                <Text style={styles.timeText}>{item.time}</Text>
              </View>
            ) : null}
          </View>
          <View style={styles.metaRow}>
            {item.forWho === 'ambos' ? (
              <View style={styles.miniCouple} accessible={false}>
                <Avatar personId="elias" size={20} />
                <View style={{ marginLeft: -7 }}>
                  <Avatar personId="erica" size={20} />
                </View>
              </View>
            ) : (
              <Avatar personId={whoId} size={20} />
            )}
            <Text style={styles.meta} numberOfLines={2}>
              {whoLabel}
              {item.notifyDayBefore || item.notifyOnDay || item.notifyTwoDaysBefore || item.notifyAtTime
                ? ' · lembrete'
                : ''}
              {repeatLabel(item) ? ` · ${repeatLabel(item)}` : ''}
            </Text>
          </View>
          {item.notes ? (
            <Text style={styles.notes} numberOfLines={2}>
              {item.notes}
            </Text>
          ) : null}
        </View>
      </View>
    </PressableScale>
  );
}

export function Fab({ label = 'Combinar', compact, onPress, style }) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint="Abre o formulário para combinar um plano"
      style={[styles.fab, shadow.fab, style]}
      onPress={onPress}
      center
    >
      <View style={[styles.fabInner, compact && styles.fabInnerCompact]}>
        <Ionicons name="heart" size={16} color={colors.white} accessibilityElementsHidden />
        {compact ? null : <Text style={styles.fabText}>{label}</Text>}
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
    marginTop: space.section,
    marginBottom: space.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  sectionTitle: { ...type.section, flex: 1 },
  sectionBadge: {
    backgroundColor: colors.peach,
    borderRadius: 999,
    minWidth: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  sectionCount: { ...type.caption, color: colors.roseDark, fontWeight: '700' },
  setting: {
    marginTop: space.lg,
    backgroundColor: colors.card,
    borderRadius: 22,
    padding: space.lg,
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
  settingTitle: { ...type.body, fontWeight: '700', flexShrink: 1 },
  settingText: { ...type.meta, marginTop: 2, flexShrink: 1 },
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
    paddingVertical: 10,
    minHeight: 44,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    overflow: 'hidden',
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
    includeFontPadding: false,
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
    borderRadius: radius.lg,
    paddingVertical: space.xl,
    paddingHorizontal: space.lg,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'flex-start',
    gap: space.sm,
  },
  emptyIconAlone: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.xs,
  },
  emptyIconAgenda: {
    backgroundColor: colors.blush,
    borderColor: colors.roseLine,
  },
  emptyTitle: { ...type.section },
  emptyText: { ...type.bodyMuted, lineHeight: 22 },
  emptyCta: {
    marginTop: space.sm,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.lg,
    minHeight: 48,
    backgroundColor: colors.roseDark,
    borderRadius: radius.md,
  },
  emptyCtaText: { ...type.label, color: colors.white, fontWeight: '700' },
  card: {
    borderRadius: radius.md,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    marginBottom: space.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardInner: {
    flexDirection: 'row',
    width: '100%',
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  cardTitle: { ...type.body, flex: 1, minWidth: 0, fontWeight: '700' },
  timePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.card,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
    flexShrink: 0,
  },
  timeText: { color: colors.teal, fontWeight: '700', fontSize: 12, fontFamily: font },
  metaRow: { marginTop: space.sm, flexDirection: 'row', alignItems: 'center', gap: 6 },
  meta: { ...type.meta, flex: 1, minWidth: 0, flexShrink: 1 },
  notes: { ...type.meta, marginTop: 6, color: colors.ink, flexShrink: 1 },
  fab: {
    backgroundColor: colors.roseDark,
    borderRadius: 999,
  },
  fabInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    paddingHorizontal: 20,
    height: 56,
    minWidth: 56,
  },
  fabInnerCompact: {
    paddingHorizontal: 16,
    height: 52,
  },
  fabText: { ...type.body, color: colors.white, fontWeight: '700' },
});
