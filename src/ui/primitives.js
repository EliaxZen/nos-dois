import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useReducedMotion } from 'react-native-reanimated';
import { useOptionalApp } from '../context/AppContext';
import { hapticSelect, hapticTap } from '../lib/haptics';
import { fetchAvatar, photosAvailable } from '../lib/photos';
import { repeatLabel } from '../lib/options';
import { openCardMenu } from './detailBus';
import { syncLine } from '../lib/presence';
import { subscribeCloudStatus } from '../lib/sync';
import {
  colors,
  font,
  motion,
  people,
  personColor,
  radius,
  shadow,
  solidOf,
  space,
  themedStyles,
  type,
} from '../theme';
import { FloatBreath, HeartLoader, PressableScale, PulseDot, RollingText, SettleIn, StampOnSelect } from './motion';
import { useSeason } from './useSeason';
import { webPressStyle } from './webChrome';

function breakLong(text) {
  return String(text || '').replace(/([/?&=])/g, '$1​');
}

const webFocusable = Platform.OS === 'web' ? { dataSet: { focusable: 'true' } } : null;

// expo-image é nativo: sem ele (APK antigo/web) fica a inicial
let ExpoImage = null;
try {
  ExpoImage = require('expo-image').Image;
} catch (_error) {
  ExpoImage = null;
}

const avatarUris = new Map(); // photoId -> uri: evita ler o disco em cada avatar de cada lista

/** Foto de perfil da pessoa (cache local; baixa 1x por photoId; tenta de novo a cada 15s). null = usa a inicial. */
function useAvatarUri(personId) {
  const app = useOptionalApp();
  const code = app && app.coupleCode;
  const entry = app && app.bag && app.bag.avatars && app.bag.avatars[personId];
  const photoId = entry && entry.photoId;
  const [got, setGot] = useState(null); // { id, uri } baixado/lido do disco depois da 1ª renderização
  const usable = !!(photoId && code && ExpoImage && photosAvailable());
  useEffect(() => {
    if (!usable || avatarUris.has(photoId)) return undefined;
    let alive = true;
    let timer;
    const load = async () => {
      const uri = await fetchAvatar(code, personId, photoId);
      if (!alive) return;
      if (uri) {
        avatarUris.set(photoId, uri);
        setGot({ id: photoId, uri });
      } else timer = setTimeout(load, 15000);
    };
    load();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [usable, code, personId, photoId]);
  const uri = !usable ? null : avatarUris.get(photoId) || (got && got.id === photoId ? got.uri : null);
  return uri;
}

export function Avatar({ personId, size = 42 }) {
  const person = people[personId] || { initial: 'N', color: colors.rose };
  const uri = useAvatarUri(personId);
  const reduce = useReducedMotion();
  const [failed, setFailed] = useState(null);
  const photo = uri && failed !== uri ? uri : null;
  return (
    <View
      accessible={photo ? true : undefined}
      accessibilityRole={photo ? 'image' : undefined}
      accessibilityLabel={photo ? `Foto de ${person.name || person.initial}` : undefined}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: person.color,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: colors.line,
        overflow: 'hidden',
      }}
    >
      <Text
        maxFontSizeMultiplier={1.2}
        // inicial proporcional ao círculo — não é um passo da escala de texto
        style={{ color: colors.onPop, fontWeight: '900', fontFamily: font, fontSize: size * 0.42 }}
      >
        {person.initial}
      </Text>
      {photo ? (
        <ExpoImage
          source={{ uri: photo }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={reduce ? 0 : 200}
          onError={() => setFailed(photo)}
          accessible={false}
        />
      ) : null}
    </View>
  );
}

export function CoupleAvatars({ size = 44 }) {
  const heart = Math.max(16, Math.round(size * 0.42));
  return (
    <SettleIn>
      <View
        style={[styles.couple, { paddingBottom: space.xs }]}
        accessible
        accessibilityRole="image"
        accessibilityLabel="Elias e Érica"
      >
        <SettleIn delay={40}>
          <Avatar personId="elias" size={size} />
        </SettleIn>
        <SettleIn delay={90} style={{ marginLeft: -space.md }}>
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
          <Ionicons name="heart" size={Math.max(8, heart - 7)} color={colors.roseSolid} />
        </SettleIn>
      </View>
    </SettleIn>
  );
}

// `full` is read by ChipRow via child.props, not here.
export function Chip({ label, active, onPress, color = colors.teal, accessibilityHint }) {
  // Branco sobre rose/lilac/gold puro não passa AA — o chip ativo usa a versão sólida.
  const fill = solidOf(color);
  // mola no toque + "carimbo" quando vira o escolhido (StampOnSelect)
  return (
    <StampOnSelect active={!!active}>
      <PressableScale
        center
        onPress={(e) => {
          if (!active) hapticSelect();
          if (onPress) onPress(e);
        }}
        accessibilityRole="button"
        accessibilityLabel={typeof label === 'string' ? label : undefined}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ selected: !!active }}
        style={[styles.chip, active && [{ backgroundColor: fill }, styles.chipOn]]}
      >
        <Text style={[styles.chipText, active && styles.chipTextOn]} numberOfLines={2}>
          {label}
        </Text>
      </PressableScale>
    </StampOnSelect>
  );
}

export function ChipRow({ children, style, columns }) {
  const items = React.Children.toArray(children).filter(Boolean);
  const cols = columns || (items.length === 3 ? 3 : 2);
  const cellStyle = { width: `${100 / cols}%`, padding: space.xs };
  return (
    <View style={[styles.chipRow, style]}>
      {items.map((child, index) => (
        <View key={child.key || index} style={child.props && child.props.full ? styles.chipCellFull : cellStyle}>
          {child}
        </View>
      ))}
    </View>
  );
}

export function SectionTitle({ title, count }) {
  const season = useSeason();
  return (
    <View style={styles.sectionRow}>
      <View style={styles.sectionTitleWrap}>
        <View style={[styles.sectionMark, { backgroundColor: season.mark }]} />
        <Text style={styles.sectionTitle} accessibilityRole="header" accessibilityLevel={2}>
          {title}
        </Text>
      </View>
      {count != null ? (
        <View style={styles.sectionBadge} accessible accessibilityLabel={`${count} planos`}>
          <RollingText value={count} style={styles.sectionCount} />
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
            <Ionicons name={icon} size={18} color={colors.roseDark} />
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

/** Lista agrupada: um fundo, linhas finas entre as rows — em vez de um card por item. */
export function Group({ title, children, style }) {
  const rows = React.Children.toArray(children).filter(Boolean);
  if (!rows.length) return null;
  return (
    <View style={style}>
      {title ? (
        <Text style={styles.groupTitle} accessibilityRole="header">
          {title}
        </Text>
      ) : null}
      <View style={styles.group}>
        {rows.map((row, index) => (
          <View key={row.key || index}>
            {index > 0 ? <View style={styles.groupSep} /> : null}
            {row}
          </View>
        ))}
      </View>
    </View>
  );
}

/** Row tocável de lista agrupada: ícone, texto, detalhe e chevron. Press = fundo, sem squish. */
export function ActionRow({
  icon,
  label,
  detail,
  onPress,
  loading,
  disabled,
  tone = 'default',
  chevron = true,
  accessibilityLabel,
  accessibilityHint,
}) {
  const danger = tone === 'danger';
  const busy = !!loading;
  const off = !!disabled || busy;
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: off, busy }}
      {...webFocusable}
      style={(state) => [styles.row, state.pressed && styles.rowPressed, webPressStyle(state, off)]}
    >
      {icon || busy ? (
        <View style={[styles.rowIcon, danger && styles.rowIconDanger]}>
          {busy ? (
            <HeartLoader size={8} color={colors.roseDark} mono />
          ) : (
            <Ionicons
              name={icon}
              size={18}
              color={danger ? colors.danger : colors.roseDark}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
            />
          )}
        </View>
      ) : null}
      <View style={styles.rowCopy}>
        <Text style={[styles.rowLabel, danger && styles.rowLabelDanger]} numberOfLines={2}>
          {label}
        </Text>
        {detail ? (
          <Text style={styles.rowDetail} numberOfLines={2}>
            {detail}
          </Text>
        ) : null}
      </View>
      {chevron && onPress && !danger ? (
        <Ionicons name="chevron-forward" size={18} color={colors.muted} accessibilityElementsHidden />
      ) : null}
    </Pressable>
  );
}

/** Cores de cada variante no tema ativo. */
function buttonColors(variant) {
  switch (variant) {
    case 'teal':
      return { bg: colors.tealSolid, fg: colors.white, icon: colors.white, border: colors.line };
    case 'outline':
      return { bg: colors.card, fg: colors.ink, icon: colors.ink, border: colors.line };
    case 'ghost':
      return { bg: 'transparent', fg: colors.ink, icon: colors.ink, underline: true };
    case 'danger':
      return { bg: colors.alertSoft, fg: colors.danger, icon: colors.danger, border: colors.line };
    default:
      return { bg: colors.rose, fg: colors.onPop, icon: colors.onPop, border: colors.line };
  }
}

export function Button({ label, onPress, variant = 'primary', loading, icon, disabled, style }) {
  const v = buttonColors(variant);
  const busy = !!loading;

  return (
    <PressableScale
      onPress={(e) => {
        if (variant === 'primary' || variant === 'teal') hapticTap();
        if (onPress) onPress(e);
      }}
      disabled={busy || !!disabled}
      accessibilityLabel={label}
      accessibilityState={{ busy, disabled: busy || !!disabled }}
      center
      style={[
        styles.button,
        { backgroundColor: v.bg },
        v.border && [{ borderWidth: 2, borderColor: v.border }, shadow.card],
        disabled && !busy && (v.border ? styles.buttonOff : styles.buttonOffFlat),
        style,
      ]}
    >
      <View style={styles.buttonRow}>
        {busy ? (
          <HeartLoader size={13} color={v.icon} mono />
        ) : icon ? (
          <Ionicons name={icon} size={18} color={disabled ? colors.muted : v.icon} />
        ) : null}
        <Text
          style={[
            styles.buttonText,
            { color: v.fg },
            v.underline && styles.buttonTextLink,
            disabled && !busy && styles.buttonTextOff,
          ]}
          numberOfLines={2}
        >
          {label}
        </Text>
      </View>
    </PressableScale>
  );
}

/** SY-02: estado real do sync (conectando/enviando/sincronizado há Xs/offline/erro/código mudou). */
export function StatusPill({ code, presenceLabel }) {
  const [cloud, setCloud] = React.useState({ status: 'sending', at: 0 });
  const [, tick] = React.useState(0);
  React.useEffect(() => subscribeCloudStatus((status, at) => setCloud({ status, at })), []);
  React.useEffect(() => {
    const timer = setInterval(() => tick((n) => n + 1), 15000);
    return () => clearInterval(timer);
  }, []);
  const { status, at } = cloud;
  const ok = status === 'online' || status === 'sending';
  const bad = status === 'error' || status === 'moved';
  const live = ok ? presenceLabel || null : null;
  const partnerHere = !!(live && /agora/.test(live));
  const line = syncLine(status, at);
  const label = `${line}, código ${code}${live ? `, ${live}` : ''}`;
  const bg = bad ? colors.alertSoft : !ok ? colors.warnSoft : partnerHere ? colors.okSoft : colors.card;
  const fg = bad ? colors.danger : !ok ? colors.warnInk : partnerHere ? colors.teal : colors.muted;
  const dot = bad ? colors.danger : status === 'sending' || !ok ? colors.gold : colors.teal;
  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={label}
      accessibilityLiveRegion="polite"
      style={[styles.pill, { backgroundColor: bg }]}
    >
      <PulseDot color={dot} />
      <Text
        style={[styles.pillText, { color: fg }]}
        numberOfLines={1}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {partnerHere && status === 'online' ? live : line}
      </Text>
    </View>
  );
}

export function EmptyState({ icon = 'cafe-outline', title, text, actionLabel, onAction, tone = 'day' }) {
  const soft = tone === 'agenda' ? colors.blush : colors.soft;
  return (
    <View style={[styles.empty, { backgroundColor: soft }]}>
      {/* AN-12: ícone "respira" devagar; reduced motion = parado */}
      <FloatBreath style={styles.emptyIcon} distance={3} duration={3000}>
        <Ionicons name={icon} size={22} color={colors.roseDark} />
      </FloatBreath>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyText}>{text}</Text>
      {actionLabel && onAction ? (
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          accessibilityHint="Abre o formulário para combinar um plano"
          onPress={onAction}
          center
          style={styles.emptyCta}
        >
          <View style={styles.buttonRow}>
            <Ionicons name="heart" size={14} color={colors.onPop} accessibilityElementsHidden />
            <Text style={styles.emptyCtaText} numberOfLines={2}>
              {actionLabel}
            </Text>
          </View>
        </PressableScale>
      ) : null}
    </View>
  );
}

export function EventCard({ item, onPress, onLongPress, onDelete }) {
  const boxRef = useRef(null);
  if (!item) return null;
  const whoId = item.forWho === 'ambos' ? item.createdBy : item.forWho;
  const accent = personColor(item.forWho === 'ambos' ? 'ambos' : whoId);
  const whoLabel = item.forWho === 'ambos' ? 'Nós dois' : people[item.forWho]?.name || 'Nós dois';
  const a11y = [item.title, item.time, whoLabel].filter(Boolean).join(', ');
  const reminder = item.notifyDayBefore || item.notifyOnDay || item.notifyTwoDaysBefore || item.notifyAtTime;
  // mede o card na janela: o detalhe dá zoom a partir desse retângulo
  const press = () => {
    if (!onPress) return;
    const box = boxRef.current;
    if (!box || typeof box.measureInWindow !== 'function') return onPress(null);
    box.measureInWindow((x, y, w, h) => onPress(w > 0 && h > 0 ? { x, y, w, h } : null));
  };
  // segurar: menu ancorado no card (editar, duplicar, compartilhar, apagar)
  const hold = (event) => {
    if (onLongPress) return onLongPress(event);
    const box = boxRef.current;
    if (!box || typeof box.measureInWindow !== 'function') return undefined;
    box.measureInWindow((x, y, w, h) => openCardMenu(item, w > 0 && h > 0 ? { x, y, w, h } : null, { onDelete }));
    return undefined;
  };
  return (
    <View ref={boxRef} collapsable={false}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={a11y}
        accessibilityHint="Abre os detalhes deste plano; segure para editar ou apagar"
        onPress={press}
        onLongPress={hold}
        delayLongPress={380}
        scaleTo={motion.pressScaleSoft}
        style={[styles.card, shadow.card]}
      >
        <View style={styles.cardInner}>
          <View style={[styles.cardAccent, { backgroundColor: accent }]} />
          <View style={styles.cardBody}>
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
                {reminder ? ' · lembrete' : ''}
                {repeatLabel(item) ? ` · ${repeatLabel(item)}` : ''}
              </Text>
              {reminder ? (
                <Ionicons name="notifications-outline" size={14} color={colors.muted} accessibilityElementsHidden />
              ) : null}
            </View>
            {item.notes ? (
              <Text style={styles.notes} numberOfLines={2}>
                {item.notes}
              </Text>
            ) : null}
          </View>
        </View>
      </PressableScale>
    </View>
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
        <Ionicons name="add" size={24} color={colors.onPop} accessibilityElementsHidden />
        {compact ? null : <Text style={styles.fabText}>{label}</Text>}
      </View>
    </PressableScale>
  );
}

const hairline = StyleSheet.hairlineWidth;

const styles = themedStyles(() => ({
  couple: { flexDirection: 'row', alignItems: 'center', position: 'relative' },
  heartBadge: {
    position: 'absolute',
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.line,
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
  sectionTitleWrap: { flexShrink: 1, alignSelf: 'flex-start', paddingHorizontal: 2 },
  // marca-texto amarelo atrás do título — hierarquia sem aumentar a fonte
  sectionMark: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 1,
    height: 10,
    backgroundColor: colors.mark,
    borderRadius: 2,
  },
  sectionTitle: { ...type.section },
  sectionBadge: {
    backgroundColor: colors.gold,
    borderWidth: 2,
    borderColor: colors.line,
    borderRadius: radius.pill,
    minWidth: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.sm,
    overflow: 'hidden', // o número rola por dentro
  },
  sectionCount: { ...type.caption, color: colors.onPop, fontWeight: '900', fontVariant: ['tabular-nums'] },
  setting: {
    marginTop: space.lg,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: space.lg,
    borderWidth: 2,
    borderColor: colors.line,
    ...shadow.card,
    overflow: 'hidden',
    width: '100%',
    maxWidth: '100%',
  },
  settingHead: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md, marginBottom: space.xs },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.blush,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingTitle: { ...type.section, flexShrink: 1 },
  settingText: { ...type.meta, marginTop: 2, flexShrink: 1 },
  groupTitle: {
    ...type.label,
    color: colors.muted,
    marginBottom: space.sm,
    marginLeft: space.xs,
  },
  group: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.line,
    ...shadow.card,
    overflow: 'hidden',
  },
  // inset alinhado ao texto da row (ícone 32 + gap)
  groupSep: { height: hairline, backgroundColor: colors.border, marginLeft: space.lg + 32 + space.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 56,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
  },
  rowPressed: { backgroundColor: colors.pressed },
  rowIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.blush,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowIconDanger: { backgroundColor: colors.alertSoft },
  rowCopy: { flex: 1, minWidth: 0 },
  rowLabel: { ...type.body, fontWeight: '600', flexShrink: 1 },
  rowLabelDanger: { color: colors.danger },
  rowDetail: { ...type.meta, marginTop: 2, flexShrink: 1 },
  // margem negativa = padding das células: chips alinham com campos e títulos ao lado
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignSelf: 'stretch',
    marginHorizontal: -space.xs,
  },
  chipCellFull: {
    width: '100%',
    padding: space.xs,
  },
  chip: {
    backgroundColor: colors.card,
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    minHeight: 44,
    borderWidth: 2,
    borderColor: colors.line,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    overflow: 'hidden',
  },
  chipPressed: { backgroundColor: colors.blush },
  chipOn: { ...shadow.card },
  chipText: {
    ...type.chip,
    textAlign: 'center',
    flexShrink: 1,
    width: '100%',
    includeFontPadding: false,
  },
  chipTextOn: { color: colors.white, fontWeight: '700' },
  button: {
    minHeight: 52,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.lg,
    marginBottom: space.sm,
  },
  // disabled estrutural (não só opacidade): sem sombra, borda tracejada, fundo apagado
  buttonOff: {
    backgroundColor: colors.soft,
    borderStyle: 'dashed',
    borderColor: colors.muted,
    boxShadow: 'none',
  },
  buttonOffFlat: { opacity: 0.55 },
  buttonTextOff: { color: colors.muted },
  buttonTextLink: { textDecorationLine: 'underline' },
  buttonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    paddingVertical: space.md,
    paddingHorizontal: space.xs,
    maxWidth: '100%',
  },
  buttonText: {
    ...type.button,
    flexShrink: 1,
    textAlign: 'center',
  },
  pill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    minHeight: 28,
    gap: space.sm,
    maxWidth: '100%',
    flexShrink: 1,
    borderWidth: 2,
    borderColor: colors.line,
  },
  pillText: { ...type.chip, flexShrink: 1 },
  empty: {
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.line,
    borderStyle: 'dashed',
    paddingVertical: space.xl,
    paddingHorizontal: space.lg,
    alignItems: 'flex-start',
    gap: space.sm,
  },
  emptyIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.xs,
  },
  emptyTitle: { ...type.section },
  emptyText: { ...type.bodyMuted },
  emptyCta: {
    marginTop: space.sm,
    alignSelf: 'flex-start',
    paddingHorizontal: space.lg,
    minHeight: 48,
    backgroundColor: colors.rose,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.line,
    ...shadow.card,
  },
  emptyCtaText: { ...type.label, color: colors.onPop, fontWeight: '800', flexShrink: 1 },
  card: {
    borderRadius: radius.md,
    backgroundColor: colors.card,
    marginBottom: space.md,
    borderWidth: 2,
    borderColor: colors.line,
    overflow: 'hidden',
  },
  cardInner: {
    flexDirection: 'row',
    width: '100%',
  },
  cardAccent: { width: 10, borderRightWidth: 2, borderRightColor: colors.line },
  cardBody: {
    flex: 1,
    minWidth: 0,
    paddingVertical: space.md,
    paddingLeft: space.md,
    paddingRight: space.lg,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: space.sm },
  cardTitle: { ...type.body, flex: 1, minWidth: 0, fontWeight: '800' },
  timePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    backgroundColor: colors.okSoft,
    borderWidth: 1.5,
    borderColor: colors.line,
    borderRadius: radius.pill,
    paddingHorizontal: space.sm,
    paddingVertical: 2,
    flexShrink: 0,
  },
  timeText: { ...type.caption, color: colors.teal, fontWeight: '700', fontVariant: ['tabular-nums'] },
  metaRow: { marginTop: space.sm, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  meta: { ...type.meta, flex: 1, minWidth: 0, flexShrink: 1 },
  notes: { ...type.meta, marginTop: space.sm, color: colors.ink, flexShrink: 1 },
  fab: {
    backgroundColor: colors.rose,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.line,
  },
  fabInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    paddingLeft: space.lg,
    paddingRight: space.xl,
    height: 56,
    minWidth: 56,
  },
  fabInnerCompact: {
    paddingLeft: space.lg,
    paddingRight: space.lg,
    height: 56,
  },
  fabText: { ...type.button, color: colors.onPop },
}));
