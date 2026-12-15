import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Calendar } from 'react-native-calendars';
import { router, useLocalSearchParams } from 'expo-router';
import { useApp } from '../context/AppContext';
import { addDays, isValidISODate, nextWeekday, todayISO } from '../lib/dates';
import { geocodePlace } from '../lib/location';
import { hapticSuccess } from '../lib/haptics';
import { REPEAT_OPTIONS, normalizeRepeat } from '../lib/options';
import { colors, personName, radius, space, themedStyles, type } from '../theme';
import '../ui/calendarLocale';
import { Screen, useLayout } from '../ui/layout';
import { FadeIn, Shimmer } from '../ui/motion';
import NativePicker from '../ui/NativePicker';
import NativeSwitchRow from '../ui/NativeSwitchRow';
import ThemedTextInput from '../ui/ThemedTextInput';
import { Button, Chip, ChipRow } from '../ui/primitives';
import { softAlert, softConfirm } from '../ui/softDialogBus';
import { useScheme } from '../theme/scheme';

const TITLE_MAX = 120;
const NOTES_MAX = 500;
const TIME_RE = /^([01]?\d|2[0-3]):([0-5]\d)$/;

const TEMPLATES = [
  { label: 'Casa da Érica', title: 'Dormir na casa da Érica' },
  { label: 'Casa do Elias', title: 'Dormir na casa do Elias' },
  { label: 'Almoço', title: 'Almoço juntos' },
  { label: 'Jantar', title: 'Jantar' },
  { label: 'Passeio', title: 'Passeio' },
  { label: 'Filme', title: 'Filme' },
  { label: 'Sexta juntos', title: 'Sexta à noite juntos' },
  { label: 'Cafezinho', title: 'Cafezinho juntos' },
];

function buildForm(prefs, existing) {
  const base = {
    title: '',
    date: nextWeekday(0),
    time: '',
    notes: '',
    forWho: prefs.defaultForWho || 'ambos',
    notifyOnDay: prefs.notifyOnDay !== false,
    notifyDayBefore: prefs.notifyDayBefore !== false,
    notifyTwoDaysBefore: !!prefs.notifyTwoDaysBefore,
    notifyAtTime: !!prefs.notifyAtTime,
    notifyHour: prefs.notifyHour || '10:00',
    repeat: prefs.defaultRepeat || 'once',
    repeatWeekly: (prefs.defaultRepeat || 'once') === 'weekly',
    privateDraft: false,
    comment: '',
    photoLink: '',
    place: '',
    placeLat: null,
    placeLon: null,
  };
  if (!existing) return base;
  return {
    ...base,
    ...existing,
    title: String(existing.title || '').slice(0, TITLE_MAX),
    notes: String(existing.notes || '').slice(0, NOTES_MAX),
    comment: String(existing.comment || '').slice(0, 160),
    photoLink: String(existing.photoLink || '').slice(0, 300),
    privateDraft: !!existing.privateDraft,
    repeat: normalizeRepeat(existing),
  };
}

function normalizeTimeInput(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  const digits = raw.replace(/[^\d]/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

function validateForm(form) {
  const errors = {};
  const title = String(form.title || '').trim();
  if (!title) {
    errors.title = 'Escreve o que vai acontecer — um título curto basta.';
  } else if (title.length > TITLE_MAX) {
    errors.title = `O título passou de ${TITLE_MAX} caracteres. Encurta um pouco.`;
  }

  if (!isValidISODate(form.date)) {
    errors.date = 'Escolhe um dia no calendário.';
  }

  const time = String(form.time || '').trim();
  if (time && !TIME_RE.test(time)) {
    errors.time = 'Hora no formato 20:00 (24h). Ou deixa em branco.';
  }

  if (form.notifyAtTime && !time) {
    errors.time = 'Marcou “no horário”, mas ainda não tem hora. Preenche ou desliga o aviso.';
  }

  const photoLink = String(form.photoLink || '').trim();
  if (photoLink && !/^https?:\/\/\S+$/i.test(photoLink)) {
    errors.photoLink = 'O link precisa começar com https:// (Drive, álbum…). Ou deixa em branco.';
  }

  const notes = String(form.notes || '');
  if (notes.length > NOTES_MAX) {
    errors.notes = `A nota passou de ${NOTES_MAX} caracteres.`;
  }

  return errors;
}

/** Link direto / notificação abre o form sem histórico: volta pra agenda. */
function leaveForm() {
  if (router.canGoBack()) router.back();
  else router.replace('/home');
}

function FieldError({ message }) {
  if (!message) return null;
  return (
    <Text style={styles.fieldError} accessibilityLiveRegion="polite" accessibilityRole="alert">
      {message}
    </Text>
  );
}

export default function EventFormScreen() {
  const scheme = useScheme(); // re-pinta a tela quando o tema claro/escuro troca
  const { ready, events, upsertEvent, deleteEvent, who, saving, prefs, synced, bag, markEventSeen } = useApp();
  const { width, pad, compact } = useLayout();
  const calWidth = Math.max(260, Math.min(width, 560) - pad * 2 - 32);
  const params = useLocalSearchParams();
  const eventId = params.eventId ? String(params.eventId) : undefined;
  const copyId = params.copyId ? String(params.copyId) : undefined;
  const ideaTitle = params.ideaTitle ? String(params.ideaTitle) : undefined;
  const ideaDate = params.ideaDate ? String(params.ideaDate) : undefined;
  const existing = events.find((item) => item.id === eventId);
  const loadingRemote = !!eventId && !existing && !ready;
  const missingRemote = !!eventId && !existing && ready;
  const busyRef = useRef(false);
  const formFrom = useRef(existing ? existing.id : null);

  const [form, setForm] = useState(() => {
    const next = buildForm(prefs, existing);
    // duplicar: parte do plano copiado, sem a identidade dele, numa data nova
    const source = !existing && copyId ? events.find((item) => item.id === copyId) : null;
    if (source) {
      Object.assign(next, buildForm(prefs, source), { date: nextWeekday(0) });
      ['id', 'createdAt', 'createdBy', 'updatedAt', 'fieldAt', 'fieldStamp', 'occurrenceKey'].forEach((key) => {
        delete next[key];
      });
    }
    if (!existing && ideaTitle) next.title = String(ideaTitle).slice(0, TITLE_MAX);
    if (!existing && ideaDate && /^\d{4}-\d{2}-\d{2}$/.test(String(ideaDate))) next.date = ideaDate;
    return next;
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [placeBusy, setPlaceBusy] = useState(false);
  const [placeMsg, setPlaceMsg] = useState('');

  // LE-14: só o lugar do plano ganha coordenadas (sincronizam); a posição do celular nunca.
  const findPlace = async () => {
    if (placeBusy) return;
    setPlaceBusy(true);
    setPlaceMsg('');
    const found = await geocodePlace(form.place).catch(() => null);
    setPlaceBusy(false);
    if (!found) {
      setPlaceMsg('Não achei esse lugar. Tenta com rua e cidade.');
      return;
    }
    setForm((prev) => ({ ...prev, placeLat: found.lat, placeLon: found.lon }));
    setPlaceMsg(`Marcado: ${found.label}`);
  };

  // Boot/deep link: o plano chega depois do 1º render — preenche o form uma vez, sem pisar em edição.
  useEffect(() => {
    if (!existing || formFrom.current === existing.id) return;
    formFrom.current = existing.id;
    setForm(buildForm(prefs, existing));
  }, [existing, prefs]);

  const seenId = existing ? existing.id : null;
  useEffect(() => {
    if (seenId) markEventSeen(seenId).catch(() => {});
    // Só por plano: markEventSeen muda a cada bag novo e re-disparava (loop de gravações).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seenId]);

  const set = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
    if (formError) setFormError('');
  };

  const notifyLabel = useMemo(() => {
    const bits = [];
    if (form.notifyTwoDaysBefore) bits.push('2 dias antes');
    if (form.notifyDayBefore) bits.push('1 dia antes');
    if (form.notifyOnDay) bits.push('no dia');
    if (form.notifyAtTime && form.time) bits.push(`no horário ${form.time}`);
    if (form.time && Number(form.leaveMin) > 0) bits.push(`hora de sair (${form.leaveMin} min antes)`);
    return bits.length ? bits.join(', ') : 'Sem lembrete';
  }, [form.notifyOnDay, form.notifyDayBefore, form.notifyTwoDaysBefore, form.notifyAtTime, form.time, form.leaveMin]);

  const save = async () => {
    if (busyRef.current || saving) return;
    const nextErrors = validateForm(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      setFormError('Confere os campos em destaque e tenta de novo.');
      return;
    }

    busyRef.current = true;
    setFormError('');
    try {
      const repeat = form.repeat || 'once';
      await upsertEvent({
        ...form,
        title: String(form.title).trim().slice(0, TITLE_MAX),
        notes: String(form.notes || '')
          .trim()
          .slice(0, NOTES_MAX),
        comment: String(form.comment || '')
          .trim()
          .slice(0, 160),
        photoLink: String(form.photoLink || '')
          .trim()
          .slice(0, 300),
        privateDraft: !!form.privateDraft,
        place: String(form.place || '')
          .trim()
          .slice(0, 80),
        placeLat: String(form.place || '').trim() ? form.placeLat : null,
        placeLon: String(form.place || '').trim() ? form.placeLon : null,
        time: String(form.time || '').trim(),
        createdBy: existing?.createdBy || who,
        createdAt: existing?.createdAt,
        id: existing?.id,
        repeat,
        repeatWeekly: repeat === 'weekly',
      });
      if (!synced) {
        await softAlert(
          'Guardado neste celular',
          'Sem internet agora — quando voltar, o outro celular vê o plano também.'
        );
      }
      hapticSuccess();
      leaveForm();
    } catch (error) {
      setFormError((error && error.message) || 'Não salvou. Tenta de novo em alguns segundos.');
    } finally {
      busyRef.current = false;
    }
  };

  const remove = async () => {
    if (!existing || !existing.id || busyRef.current) return;
    const choice = await softConfirm(
      'Apagar este plano?',
      'Os dois deixam de ver ele na agenda. Dá para criar de novo depois — sem drama.',
      { confirmLabel: 'Apagar plano', cancelLabel: 'Manter', destructive: true }
    );
    if (choice !== 'confirm') return;
    busyRef.current = true;
    try {
      await deleteEvent(existing.id);
      leaveForm();
    } catch (error) {
      setFormError((error && error.message) || 'Não apagou. Tenta de novo.');
    } finally {
      busyRef.current = false;
    }
  };

  if (loadingRemote) {
    return (
      <Screen scroll>
        <Text style={styles.lead} accessibilityLiveRegion="polite">
          Abrindo o plano…
        </Text>
        {/* AN-03: esqueleto do formulário em vez de tela vazia */}
        <View style={{ gap: space.md, marginTop: space.lg }}>
          <Shimmer height={48} />
          <Shimmer height={20} width="40%" radius={radius.sm} />
          <Shimmer height={96} style={{ backgroundColor: colors.blush }} />
        </View>
      </Screen>
    );
  }

  if (missingRemote) {
    return (
      <Screen scroll>
        <FadeIn>
          <Text style={styles.title}>Plano não encontrado</Text>
          <Text style={styles.lead}>
            Esse plano pode ter sido apagado no outro celular, ou a agenda ainda não sincronizou.
          </Text>
          <Button label="Voltar à agenda" icon="arrow-back" onPress={leaveForm} />
          <Button label="Combinar um plano novo" variant="outline" onPress={() => router.replace('/event-form')} />
        </FadeIn>
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <FadeIn>
        <Text style={styles.title}>{existing ? 'Editar plano' : 'Combinar um plano'}</Text>
        <Text style={styles.lead}>
          {existing
            ? 'O que muda aqui aparece nos dois celulares quando a sincronização rodar.'
            : 'Escolhe um atalho ou escreve do jeito de vocês. Só o título é obrigatório.'}
        </Text>
        {!synced ? (
          <Text style={styles.offlineBanner} accessibilityLiveRegion="polite">
            Sem sincronizar agora — o plano fica neste celular até a internet voltar.
          </Text>
        ) : null}
      </FadeIn>

      <View style={[styles.block, errors.title ? styles.blockWarn : null]}>
        <Text style={[styles.label, styles.labelFirst]}>O que</Text>
        <ChipRow>
          {TEMPLATES.map((item) => (
            <Chip
              key={item.title}
              label={item.label}
              active={form.title === item.title}
              onPress={() => set('title', item.title)}
              color={colors.rose}
            />
          ))}
        </ChipRow>
        <ThemedTextInput
          value={form.title}
          onChangeText={(value) => set('title', value.slice(0, TITLE_MAX))}
          placeholder="Ex.: domingo juntos, pizza e filme"
          placeholderTextColor={colors.muted}
          variant="field"
          invalid={!!errors.title}
          style={{ marginTop: space.md }}
          maxLength={TITLE_MAX}
          accessibilityLabel="Título do plano"
        />
        <Text style={styles.counter}>
          {String(form.title || '').length}/{TITLE_MAX}
        </Text>
        <FieldError message={errors.title} />
      </View>

      <View style={[styles.block, errors.date || errors.time ? styles.blockWarn : null]}>
        <Text style={[styles.label, styles.labelFirst]}>Quando</Text>
        <ChipRow>
          {[
            ['Hoje', todayISO()],
            ['Amanhã', addDays(todayISO(), 1)],
            ['Sexta', nextWeekday(5)],
            ['Sábado', nextWeekday(6)],
            ['Domingo', nextWeekday(0)],
          ].map(([label, value]) => (
            <Chip key={label} label={label} active={form.date === value} onPress={() => set('date', value)} />
          ))}
        </ChipRow>
        <FieldError message={errors.date} />
        <View style={styles.calendarWrap}>
          <Calendar
            key={scheme}
            current={form.date}
            onDayPress={(day) => {
              if (day && day.dateString) set('date', day.dateString);
            }}
            markedDates={{
              [form.date]: { selected: true, selectedColor: colors.roseSolid, selectedTextColor: colors.white },
            }}
            theme={{
              backgroundColor: colors.card,
              calendarBackground: colors.card,
              selectedDayBackgroundColor: colors.ink,
              selectedDayTextColor: colors.inkOn,
              todayTextColor: colors.roseDark,
              arrowColor: colors.roseDark,
              monthTextColor: colors.ink,
              textSectionTitleColor: colors.muted,
              dayTextColor: colors.ink,
              textDisabledColor: colors.disabledInk,
              dotColor: colors.roseDark,
              selectedDotColor: colors.inkOn,
              indicatorColor: colors.rose,
              textDayFontSize: compact ? 14 : 16,
              textDayHeaderFontSize: compact ? 11 : 13,
              textMonthFontSize: compact ? 14 : 16,
            }}
            style={[styles.calendar, { width: calWidth }]}
          />
        </View>

        <Text style={styles.label}>Hora (opcional)</Text>
        <ThemedTextInput
          value={form.time}
          onChangeText={(value) => set('time', normalizeTimeInput(value))}
          placeholder="20:00"
          placeholderTextColor={colors.muted}
          keyboardType="numbers-and-punctuation"
          variant="field"
          invalid={!!errors.time}
          maxLength={5}
          accessibilityLabel="Hora do plano"
          accessibilityHint="Formato 24 horas, por exemplo 20 dois pontos 00"
        />
        <FieldError message={errors.time} />
      </View>

      <View style={styles.block}>
        <Text style={[styles.label, styles.labelFirst]}>Detalhes</Text>
        <NativePicker
          label="Repetir"
          selectedValue={form.repeat || 'once'}
          onValueChange={(value) => set('repeat', value)}
          options={REPEAT_OPTIONS.map((item) => ({ value: item.id, label: item.label }))}
          hint={
            form.repeat === 'altWeekends'
              ? 'Bom para revezar casa: um fim de semana na Érica, o outro no Elias.'
              : form.repeat === 'weekends'
                ? 'Aparece no sábado e no domingo, toda semana.'
                : form.repeat === 'once'
                  ? 'Só nesta data.'
                  : 'Continua aparecendo nas próximas datas.'
          }
        />

        <Text style={styles.fieldHint}>Pra quem</Text>
        <ChipRow>
          <Chip
            label="Nós dois"
            active={form.forWho === 'ambos'}
            onPress={() => set('forWho', 'ambos')}
            color={colors.gold}
          />
          <Chip
            label="Elias"
            active={form.forWho === 'elias'}
            onPress={() => set('forWho', 'elias')}
            color={colors.lilac}
          />
          <Chip
            label="Érica"
            active={form.forWho === 'erica'}
            onPress={() => set('forWho', 'erica')}
            color={colors.rose}
          />
        </ChipRow>

        <Text style={styles.fieldHint}>Lembrete</Text>
        <View style={styles.switchBlock}>
          <NativeSwitchRow
            label="2 dias antes"
            value={!!form.notifyTwoDaysBefore}
            onValueChange={(v) => set('notifyTwoDaysBefore', v)}
          />
          <NativeSwitchRow
            label="1 dia antes"
            value={!!form.notifyDayBefore}
            onValueChange={(v) => set('notifyDayBefore', v)}
          />
          <NativeSwitchRow label="No dia" value={!!form.notifyOnDay} onValueChange={(v) => set('notifyOnDay', v)} />
          <NativeSwitchRow
            label="No horário"
            value={!!form.notifyAtTime}
            onValueChange={(v) => set('notifyAtTime', v)}
            hint="Precisa da hora marcada acima"
          />
        </View>
        {form.time ? (
          <>
            <Text style={styles.fieldHint}>Avisar a hora de sair</Text>
            <ChipRow>
              {[0, 15, 30, 45, 60].map((min) => (
                <Chip
                  key={min}
                  label={min ? `${min} min de trajeto` : 'Não precisa'}
                  active={(Number(form.leaveMin) || 0) === min}
                  onPress={() => set('leaveMin', min)}
                />
              ))}
            </ChipRow>
          </>
        ) : null}
        <Text style={styles.help}>{notifyLabel}.</Text>
        <NativePicker
          label="Horário do aviso"
          selectedValue={form.notifyHour || '10:00'}
          onValueChange={(value) => set('notifyHour', value)}
          options={['08:00', '10:00', '12:00', '18:00', '20:00'].map((hour) => ({
            value: hour,
            label: hour,
          }))}
        />

        <Text style={styles.fieldHint}>Lugar (opcional)</Text>
        <ThemedTextInput
          value={form.place}
          onChangeText={(value) => {
            setForm((prev) => ({ ...prev, place: value.slice(0, 80), placeLat: null, placeLon: null }));
            setPlaceMsg('');
          }}
          placeholder="Restaurante, rua e cidade…"
          placeholderTextColor={colors.muted}
          variant="field"
          maxLength={80}
          accessibilityLabel="Lugar do plano"
        />
        {String(form.place || '').trim().length >= 3 ? (
          <Button
            label={form.placeLat != null ? 'Lugar marcado — buscar de novo' : 'Marcar no mapa'}
            icon="location-outline"
            variant="outline"
            loading={placeBusy}
            onPress={findPlace}
          />
        ) : null}
        <Text style={styles.help}>
          {placeMsg ||
            (form.placeLat != null
              ? 'Lugar marcado. Com o aviso por lugar ligado nos Ajustes, o celular avisa ao chegar perto.'
              : 'Só o lugar do plano vai pro outro celular — a sua posição nunca.')}
        </Text>

        <Text style={styles.fieldHint}>Nota</Text>
        <ThemedTextInput
          value={form.notes}
          onChangeText={(value) => set('notes', value.slice(0, NOTES_MAX))}
          placeholder="Levar pijama, pedir pizza…"
          placeholderTextColor={colors.muted}
          variant="field"
          invalid={!!errors.notes}
          multiline
          maxLength={NOTES_MAX}
          accessibilityLabel="Nota do plano"
        />
        <Text style={styles.counter}>
          {String(form.notes || '').length}/{NOTES_MAX}
        </Text>
        <FieldError message={errors.notes} />

        <Text style={styles.fieldHint}>Recadinho curto</Text>
        <ThemedTextInput
          value={form.comment}
          onChangeText={(value) => set('comment', value.slice(0, 160))}
          placeholder="Levo o vinho…"
          placeholderTextColor={colors.muted}
          variant="field"
          maxLength={160}
          accessibilityLabel="Recadinho curto"
        />

        <Text style={styles.fieldHint}>Link da foto / memória</Text>
        <ThemedTextInput
          value={form.photoLink}
          onChangeText={(value) => set('photoLink', value.slice(0, 300))}
          placeholder="https://… (Drive, álbum…)"
          placeholderTextColor={colors.muted}
          variant="field"
          invalid={!!errors.photoLink}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          maxLength={300}
          accessibilityLabel="Link da foto ou memória"
        />
        <FieldError message={errors.photoLink} />

        <View style={styles.switchBlock}>
          <NativeSwitchRow
            label="Só pra mim (rascunho)"
            hint="O outro não vê até você desligar"
            value={!!form.privateDraft}
            onValueChange={(v) => set('privateDraft', v)}
          />
        </View>

        {existing && bag && bag.eventReads && bag.eventReads[existing.id] ? (
          <Text style={styles.help}>
            Visto: Elias {bag.eventReads[existing.id].elias ? '· sim' : '· ainda não'} · Érica{' '}
            {bag.eventReads[existing.id].erica ? '· sim' : '· ainda não'}
          </Text>
        ) : null}
      </View>

      {formError ? (
        <Text style={styles.formError} accessibilityLiveRegion="polite" accessibilityRole="alert">
          {formError}
        </Text>
      ) : null}

      <View style={{ height: space.md }} />
      <Button label={saving ? 'guardando…' : 'Salvar na agenda'} icon="heart" loading={saving} onPress={save} />
      {existing ? (
        <Button label="Apagar plano" icon="trash-outline" variant="danger" onPress={remove} />
      ) : (
        <Text style={styles.whoHint}>Combinando como {personName(who)}</Text>
      )}
    </Screen>
  );
}

const styles = themedStyles(() => ({
  title: { ...type.title, marginTop: space.sm },
  lead: { ...type.bodyMuted, marginTop: space.sm, marginBottom: space.sm },
  offlineBanner: {
    ...type.meta,
    marginTop: space.sm,
    marginBottom: space.sm,
    color: colors.warnInk,
    fontWeight: '600',
    backgroundColor: colors.warnSoft,
    borderRadius: radius.sm,
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    overflow: 'hidden',
  },
  block: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.line,
    padding: space.lg,
    marginTop: space.lg,
    overflow: 'hidden',
    width: '100%',
    maxWidth: '100%',
  },
  blockWarn: { borderColor: colors.danger, borderWidth: 1 },
  label: { ...type.section, marginTop: space.xl, marginBottom: space.sm },
  labelFirst: { marginTop: 0 },
  fieldHint: { ...type.label, marginTop: space.xl, marginBottom: space.sm },
  help: { ...type.meta, marginTop: space.sm, flexShrink: 1 },
  whoHint: { ...type.meta, textAlign: 'center', marginTop: space.sm },
  counter: { ...type.caption, marginTop: space.xs, textAlign: 'right', fontVariant: ['tabular-nums'] },
  fieldError: { ...type.meta, color: colors.danger, fontWeight: '600', marginTop: space.sm },
  formError: {
    ...type.label,
    color: colors.danger,
    marginTop: space.lg,
    textAlign: 'center',
  },
  switchBlock: {
    marginTop: space.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  calendarWrap: {
    marginTop: space.md,
    borderRadius: radius.md,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: colors.line,
    alignSelf: 'stretch',
  },
  calendar: { width: '100%' },
}));
