import React, { useMemo, useRef, useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, View } from 'react-native';
import { Calendar } from 'react-native-calendars';
import { router, useLocalSearchParams } from 'expo-router';
import { useApp } from '../context/AppContext';
import { addDays, nextWeekday, todayISO } from '../lib/dates';
import { REPEAT_OPTIONS, normalizeRepeat } from '../lib/options';
import { colors, personName, radius, space, type } from '../theme';
import '../ui/calendarLocale';
import { Screen, useLayout } from '../ui/layout';
import { FadeIn } from '../ui/motion';
import NativePicker from '../ui/NativePicker';
import NativeSwitchRow from '../ui/NativeSwitchRow';
import { Button, Chip, ChipRow } from '../ui/primitives';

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
  };
  if (!existing) return base;
  return {
    ...base,
    ...existing,
    title: String(existing.title || '').slice(0, TITLE_MAX),
    notes: String(existing.notes || '').slice(0, NOTES_MAX),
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

  if (!form.date || !/^\d{4}-\d{2}-\d{2}$/.test(String(form.date))) {
    errors.date = 'Escolhe um dia no calendário.';
  }

  const time = String(form.time || '').trim();
  if (time && !TIME_RE.test(time)) {
    errors.time = 'Hora no formato 20:00 (24h). Ou deixa em branco.';
  }

  if (form.notifyAtTime && !time) {
    errors.time = 'Marcou “no horário”, mas ainda não tem hora. Preenche ou desliga o aviso.';
  }

  const notes = String(form.notes || '');
  if (notes.length > NOTES_MAX) {
    errors.notes = `A nota passou de ${NOTES_MAX} caracteres.`;
  }

  return errors;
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
  const { events, upsertEvent, deleteEvent, who, saving, prefs, synced } = useApp();
  const { width, pad, compact } = useLayout();
  const calWidth = Math.max(260, Math.min(width, 560) - pad * 2 - 32);
  const params = useLocalSearchParams();
  const eventId = params.eventId ? String(params.eventId) : undefined;
  const ideaTitle = params.ideaTitle ? String(params.ideaTitle) : undefined;
  const ideaDate = params.ideaDate ? String(params.ideaDate) : undefined;
  const existing = events.find((item) => item.id === eventId);
  const missingRemote = !!eventId && !existing;
  const busyRef = useRef(false);

  const [form, setForm] = useState(() => {
    const next = buildForm(prefs, existing);
    if (!existing && ideaTitle) next.title = String(ideaTitle).slice(0, TITLE_MAX);
    if (!existing && ideaDate && /^\d{4}-\d{2}-\d{2}$/.test(String(ideaDate))) next.date = ideaDate;
    return next;
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');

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
    return bits.length ? bits.join(', ') : 'Sem lembrete';
  }, [form.notifyOnDay, form.notifyDayBefore, form.notifyTwoDaysBefore, form.notifyAtTime, form.time]);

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
        notes: String(form.notes || '').trim().slice(0, NOTES_MAX),
        time: String(form.time || '').trim(),
        createdBy: existing?.createdBy || who,
        createdAt: existing?.createdAt,
        id: existing?.id,
        repeat,
        repeatWeekly: repeat === 'weekly',
      });
      if (!synced) {
        Alert.alert(
          'Guardado neste celular',
          'Sem internet agora — quando voltar, o outro celular vê o plano também.'
        );
      }
      router.back();
    } catch (error) {
      setFormError((error && error.message) || 'Não salvou. Tenta de novo em alguns segundos.');
    } finally {
      busyRef.current = false;
    }
  };

  const remove = () => {
    if (!existing || !existing.id || busyRef.current) return;
    Alert.alert('Apagar este plano?', 'Os dois deixam de ver ele na agenda. Dá para criar de novo depois.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Apagar plano',
        style: 'destructive',
        onPress: async () => {
          if (busyRef.current) return;
          busyRef.current = true;
          try {
            await deleteEvent(existing.id);
            router.back();
          } catch (error) {
            setFormError((error && error.message) || 'Não apagou. Tenta de novo.');
          } finally {
            busyRef.current = false;
          }
        },
      },
    ]);
  };

  if (missingRemote) {
    return (
      <Screen scroll>
        <FadeIn>
          <Text style={styles.title}>Plano não encontrado</Text>
          <Text style={styles.lead}>
            Esse plano pode ter sido apagado no outro celular, ou a agenda ainda não sincronizou.
          </Text>
          <Button label="Voltar à agenda" icon="arrow-back" onPress={() => router.back()} />
          <Button
            label="Combinar um plano novo"
            variant="outline"
            onPress={() => router.replace('/event-form')}
          />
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
            : 'Escolhe um atalho ou escreve do jeito de vocês.'}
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
        <TextInput
          value={form.title}
          onChangeText={(value) => set('title', value.slice(0, TITLE_MAX))}
          placeholder="Ex.: domingo juntos, pizza e filme"
          placeholderTextColor={colors.muted}
          style={[styles.input, { marginTop: space.md }, errors.title ? styles.inputError : null]}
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
            current={form.date}
            onDayPress={(day) => {
              if (day && day.dateString) set('date', day.dateString);
            }}
            markedDates={{
              [form.date]: { selected: true, selectedColor: colors.rose },
            }}
            theme={{
              calendarBackground: colors.card,
              selectedDayBackgroundColor: colors.rose,
              todayTextColor: colors.rose,
              arrowColor: colors.teal,
              monthTextColor: colors.ink,
              textSectionTitleColor: colors.muted,
              dayTextColor: colors.ink,
              textDisabledColor: colors.border,
              textDayFontSize: compact ? 14 : 16,
              textDayHeaderFontSize: compact ? 11 : 13,
              textMonthFontSize: compact ? 14 : 16,
            }}
            style={[styles.calendar, { width: calWidth }]}
          />
        </View>

        <Text style={styles.label}>Hora (opcional)</Text>
        <TextInput
          value={form.time}
          onChangeText={(value) => set('time', normalizeTimeInput(value))}
          placeholder="20:00"
          placeholderTextColor={colors.muted}
          keyboardType="numbers-and-punctuation"
          style={[styles.input, errors.time ? styles.inputError : null]}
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
          <Chip label="Nós dois" active={form.forWho === 'ambos'} onPress={() => set('forWho', 'ambos')} color={colors.gold} />
          <Chip label="Elias" active={form.forWho === 'elias'} onPress={() => set('forWho', 'elias')} color={colors.lilac} />
          <Chip label="Érica" active={form.forWho === 'erica'} onPress={() => set('forWho', 'erica')} color={colors.rose} />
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
          <NativeSwitchRow
            label="No dia"
            value={!!form.notifyOnDay}
            onValueChange={(v) => set('notifyOnDay', v)}
          />
          <NativeSwitchRow
            label="No horário"
            value={!!form.notifyAtTime}
            onValueChange={(v) => set('notifyAtTime', v)}
            hint="Precisa da hora marcada acima"
          />
        </View>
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

        <Text style={styles.fieldHint}>Nota</Text>
        <TextInput
          value={form.notes}
          onChangeText={(value) => set('notes', value.slice(0, NOTES_MAX))}
          placeholder="Levar pijama, pedir pizza…"
          placeholderTextColor={colors.muted}
          style={[styles.input, styles.area, errors.notes ? styles.inputError : null]}
          multiline
          maxLength={NOTES_MAX}
          accessibilityLabel="Nota do plano"
        />
        <Text style={styles.counter}>
          {String(form.notes || '').length}/{NOTES_MAX}
        </Text>
        <FieldError message={errors.notes} />
      </View>

      {formError ? (
        <Text style={styles.formError} accessibilityLiveRegion="polite" accessibilityRole="alert">
          {formError}
        </Text>
      ) : null}

      <View style={{ height: space.md }} />
      <Button
        label={saving ? 'guardando…' : 'Salvar na agenda'}
        icon="heart"
        loading={saving}
        onPress={save}
      />
      {existing ? (
        <Button label="Apagar plano" variant="ghost" onPress={remove} />
      ) : (
        <Text style={styles.whoHint}>Combinando como {personName(who)}</Text>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { ...type.title, marginTop: space.sm },
  lead: { ...type.bodyMuted, marginTop: space.sm, marginBottom: space.sm },
  offlineBanner: {
    ...type.meta,
    marginTop: space.sm,
    marginBottom: space.sm,
    color: colors.roseDark,
    fontWeight: '600',
    backgroundColor: colors.blush,
    borderRadius: radius.sm,
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    overflow: 'hidden',
  },
  block: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.lg,
    marginTop: space.md,
    overflow: 'hidden',
    width: '100%',
    maxWidth: '100%',
  },
  blockWarn: { borderColor: colors.rose },
  label: { ...type.section, marginTop: space.lg, marginBottom: space.sm },
  labelFirst: { marginTop: 0 },
  fieldHint: { ...type.caption, color: colors.muted, marginTop: space.lg, marginBottom: space.sm },
  input: {
    backgroundColor: colors.soft,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    minHeight: 50,
    color: colors.ink,
    fontSize: 16,
    lineHeight: 22,
    fontFamily: type.body.fontFamily,
  },
  inputError: { borderColor: colors.danger },
  area: { minHeight: 90, textAlignVertical: 'top', paddingTop: 12 },
  help: { ...type.meta, marginTop: space.sm, flexShrink: 1 },
  whoHint: { ...type.meta, textAlign: 'center', marginTop: space.sm },
  counter: { ...type.caption, color: colors.muted, marginTop: 4, textAlign: 'right' },
  fieldError: { ...type.meta, color: colors.danger, fontWeight: '600', marginTop: space.sm },
  formError: {
    ...type.meta,
    color: colors.danger,
    fontWeight: '600',
    marginTop: space.md,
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
    borderWidth: 1,
    borderColor: colors.border,
    alignSelf: 'stretch',
  },
  calendar: { width: '100%' },
});
