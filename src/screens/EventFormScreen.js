import React, { useEffect, useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, View } from 'react-native';
import { Calendar } from 'react-native-calendars';
import { useApp } from '../context/AppContext';
import { addDays, nextWeekday, todayISO } from '../lib/dates';
import { REPEAT_OPTIONS, normalizeRepeat } from '../lib/options';
import { colors, font, personName } from '../theme';
import '../ui/calendarLocale';
import { Screen, useLayout } from '../ui/layout';
import { FadeIn } from '../ui/motion';
import { Button, Chip, ChipRow } from '../ui/primitives';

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
    repeat: normalizeRepeat(existing),
  };
}

export default function EventFormScreen({ navigation, route }) {
  const { events, upsertEvent, deleteEvent, who, saving, prefs } = useApp();
  const { titleSize, width, pad, compact } = useLayout();
  const calWidth = Math.max(260, Math.min(width, 560) - pad * 2 - 32);
  const eventId = route.params?.eventId;
  const ideaTitle = route.params?.ideaTitle;
  const ideaDate = route.params?.ideaDate;
  const existing = events.find((item) => item.id === eventId);
  const [form, setForm] = useState(() => {
    const next = buildForm(prefs, existing);
    if (!existing && ideaTitle) next.title = ideaTitle;
    if (!existing && ideaDate) next.date = ideaDate;
    return next;
  });

  useEffect(() => {
    if (existing) setForm(buildForm(prefs, existing));
  }, [eventId, existing?.updatedAt, prefs]);

  useEffect(() => {
    if (existing) return;
    setForm((prev) => ({
      ...prev,
      title: prev.title || ideaTitle || prev.title,
      date: ideaDate || prev.date,
    }));
  }, [ideaTitle, ideaDate, existing]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const notifyLabel = useMemo(() => {
    const bits = [];
    if (form.notifyTwoDaysBefore) bits.push('2 dias antes');
    if (form.notifyDayBefore) bits.push('1 dia antes');
    if (form.notifyOnDay) bits.push('no dia');
    if (form.notifyAtTime && form.time) bits.push(`no horário ${form.time}`);
    return bits.length ? bits.join(', ') : 'Sem lembrete';
  }, [form.notifyOnDay, form.notifyDayBefore, form.notifyTwoDaysBefore, form.notifyAtTime, form.time]);

  const save = async () => {
    if (!String(form.title || '').trim()) {
      Alert.alert('Falta o título', 'Escreve o que vai acontecer.');
      return;
    }
    try {
      const repeat = form.repeat || 'once';
      await upsertEvent({
        ...form,
        title: String(form.title).trim(),
        notes: String(form.notes || '').trim(),
        createdBy: existing?.createdBy || who,
        createdAt: existing?.createdAt,
        id: existing?.id,
        repeat,
        repeatWeekly: repeat === 'weekly',
      });
      navigation.goBack();
    } catch (error) {
      Alert.alert('Não salvou', (error && error.message) || 'Tenta de novo. A agenda local continua.');
    }
  };

  const remove = () => {
    Alert.alert('Apagar este plano?', 'Os dois deixam de ver ele na agenda.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Apagar',
        style: 'destructive',
        onPress: async () => {
          try {
            if (!existing || !existing.id) return;
            await deleteEvent(existing.id);
            navigation.goBack();
          } catch (error) {
            Alert.alert('Não apagou', (error && error.message) || 'Tenta de novo.');
          }
        },
      },
    ]);
  };

  return (
    <Screen scroll>
      <FadeIn>
        <Text style={styles.kicker}>{existing ? 'ajustando o combinado' : 'um plano para os dois'}</Text>
        <Text style={[styles.title, { fontSize: titleSize, lineHeight: titleSize + 6 }]}>{existing ? 'Editar plano' : 'Combinar um plano'}</Text>
        <Text style={styles.lead}>
          {existing ? 'Muda e os dois veem na hora.' : 'Um atalho rápido, ou escreve do jeito de vocês.'}
        </Text>
      </FadeIn>

      <View style={styles.block}>
        <Text style={[styles.label, styles.labelFirst]}>Atalhos</Text>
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

        <Text style={styles.label}>O que vai acontecer</Text>
        <TextInput
          value={form.title}
          onChangeText={(value) => set('title', value)}
          placeholder="Ex.: domingo na casa dela, pizza e filme"
          placeholderTextColor={colors.muted}
          style={styles.input}
        />
      </View>

      <View style={styles.block}>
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
              textDisabledColor: '#C9BBB3',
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
          onChangeText={(value) => set('time', value)}
          placeholder="20:00"
          placeholderTextColor={colors.muted}
          style={styles.input}
        />
      </View>

      <View style={styles.block}>
        <Text style={[styles.label, styles.labelFirst]}>Repetir</Text>
        <ChipRow>
          {REPEAT_OPTIONS.map((item) => (
            <Chip
              key={item.id}
              label={item.label}
              active={form.repeat === item.id}
              onPress={() => set('repeat', item.id)}
              color={colors.teal}
            />
          ))}
        </ChipRow>
        <Text style={styles.help}>
          {form.repeat === 'altWeekends'
            ? 'Bom para revezar casa: um fim de semana na Érica, o outro no Elias.'
            : form.repeat === 'weekends'
              ? 'Aparece no sábado e no domingo, toda semana.'
              : form.repeat === 'once'
                ? 'Só nesta data.'
                : 'Continua aparecendo nas próximas datas.'}
        </Text>

        <Text style={styles.label}>Pra quem</Text>
        <ChipRow>
          <Chip label="Nós dois" active={form.forWho === 'ambos'} onPress={() => set('forWho', 'ambos')} color={colors.gold} />
          <Chip label="Elias" active={form.forWho === 'elias'} onPress={() => set('forWho', 'elias')} color={colors.lilac} />
          <Chip label="Érica" active={form.forWho === 'erica'} onPress={() => set('forWho', 'erica')} color={colors.rose} />
        </ChipRow>

        <Text style={styles.label}>Lembrete</Text>
        <ChipRow>
          <Chip
            label="2 dias antes"
            active={!!form.notifyTwoDaysBefore}
            onPress={() => set('notifyTwoDaysBefore', !form.notifyTwoDaysBefore)}
          />
          <Chip
            label="1 dia antes"
            active={!!form.notifyDayBefore}
            onPress={() => set('notifyDayBefore', !form.notifyDayBefore)}
          />
          <Chip
            label="No dia"
            active={!!form.notifyOnDay}
            onPress={() => set('notifyOnDay', !form.notifyOnDay)}
            color={colors.rose}
          />
          <Chip
            label="No horário"
            active={!!form.notifyAtTime}
            onPress={() => set('notifyAtTime', !form.notifyAtTime)}
          />
        </ChipRow>
        <Text style={styles.help}>{notifyLabel}.</Text>
        <Text style={styles.help}>Horário do aviso, exceto no horário do plano:</Text>
        <TextInput
          value={form.notifyHour}
          onChangeText={(value) => set('notifyHour', value)}
          placeholder="10:00"
          placeholderTextColor={colors.muted}
          style={styles.input}
        />

        <Text style={styles.label}>Nota</Text>
        <TextInput
          value={form.notes}
          onChangeText={(value) => set('notes', value)}
          placeholder="Levar pijama, pedir pizza..."
          placeholderTextColor={colors.muted}
          style={[styles.input, styles.area]}
          multiline
        />
      </View>

      <View style={{ height: 10 }} />
      <Button label={saving ? 'guardando o plano…' : 'Salvar na agenda'} icon="heart" loading={saving} onPress={save} />
      {existing ? (
        <Button label="Apagar plano" variant="ghost" onPress={remove} />
      ) : (
        <Text style={styles.help}>Quem está combinando: {personName(who)}</Text>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  kicker: {
    marginTop: 8,
    color: colors.roseDark,
    fontWeight: '700',
    fontFamily: font,
    fontSize: 12,
    letterSpacing: 0.4,
    textTransform: 'lowercase',
  },
  title: { fontWeight: '700', color: colors.ink, marginTop: 4, fontFamily: font },
  lead: { color: colors.muted, marginBottom: 8, fontFamily: font, lineHeight: 22 },
  block: {
    backgroundColor: colors.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginTop: 12,
    overflow: 'hidden',
    width: '100%',
    maxWidth: '100%',
  },
  label: { marginTop: 12, marginBottom: 8, fontWeight: '700', color: colors.ink, fontFamily: font },
  labelFirst: { marginTop: 0 },
  input: {
    backgroundColor: colors.soft,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    minHeight: 50,
    color: colors.ink,
    fontSize: 16,
    fontFamily: font,
  },
  area: { minHeight: 90, textAlignVertical: 'top', paddingTop: 12 },
  help: { marginTop: 8, color: colors.muted, fontFamily: font, flexShrink: 1 },
  calendarWrap: {
    marginTop: 10,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    alignSelf: 'stretch',
  },
  calendar: { width: '100%' },
});
