import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { newDatePoll, pollEventId, pollMatches } from '../../lib/datePolls';
import { formatLong, isValidISODate, visibleItems } from '../../lib/dates';
import { freeTogetherDays } from '../../lib/freeSlots';
import { colors, otherPerson, personName, radius, space, themedStyles, type } from '../../theme';
import ThemedTextInput from '../ThemedTextInput';
import { Celebrate } from '../motion';
import { Button, Chip, ChipRow, SettingBlock } from '../primitives';
import { softAlert } from '../softDialogBus';

function optionLabel(o) {
  return `${formatLong(o.date)}${o.time ? ` · ${o.time}` : ''}`;
}

/** AG-01: propor 2-3 horários, o outro vota, fecha e vira plano na agenda. */
export default function DatePolls({ who, bag, updateBag, events, upsertEvent, today }) {
  const other = otherPerson(who);
  const [title, setTitle] = useState('');
  const [picked, setPicked] = useState([]);
  const [custom, setCustom] = useState('');
  const open = (bag.datePolls || []).filter((p) => p && !p.deleted && !p.closed);
  const free = freeTogetherDays(visibleItems(events), today, 14).slice(0, 6);

  const togglePick = (date) =>
    setPicked((prev) => (prev.includes(date) ? prev.filter((d) => d !== date) : [...prev, date].slice(0, 3)));

  const create = async () => {
    const extra = custom.trim();
    const [d, t] = extra.split(/\s+/);
    const dates = [...picked];
    if (extra) {
      if (!isValidISODate(d) || (t && !/^\d{1,2}:\d{2}$/.test(t))) {
        await softAlert('Data estranha', 'Usa AAAA-MM-DD e, se quiser, a hora: 2026-12-05 19:30.');
        return;
      }
      dates.push(extra);
    }
    if (!title.trim() || dates.length < 2) {
      await softAlert('Falta um pouco', 'Dá um nome e escolhe pelo menos 2 opções de dia.');
      return;
    }
    const options = dates.slice(0, 3).map((x) => {
      const [date, time] = x.split(/\s+/);
      return { date, time };
    });
    await updateBag((prev) => ({
      ...prev,
      datePolls: [...(prev.datePolls || []), newDatePoll({ title: title.trim(), options, by: who })],
    }));
    setTitle('');
    setPicked([]);
    setCustom('');
  };

  const vote = (poll, optId) =>
    updateBag((prev) => ({
      ...prev,
      datePolls: (prev.datePolls || []).map((p) => {
        if (p.id !== poll.id) return p;
        const mine = (p.votes && p.votes[who]) || { picks: {} };
        const picks = { ...(mine.picks || {}), [optId]: !(mine.picks || {})[optId] };
        return { ...p, votes: { ...(p.votes || {}), [who]: { picks, at: Date.now() } } };
      }),
    }));

  const close = async (poll, opt) => {
    try {
      await upsertEvent({
        id: pollEventId(poll),
        title: poll.title,
        date: opt.date,
        time: opt.time || '',
        forWho: 'ambos',
        repeat: 'once',
        notifyOnDay: true,
        notifyDayBefore: true,
      });
      await updateBag((prev) => ({
        ...prev,
        datePolls: (prev.datePolls || []).map((p) =>
          p.id === poll.id ? { ...p, closed: { optionId: opt.id, by: who, at: Date.now() } } : p
        ),
      }));
      await softAlert('Fechado!', `${poll.title} ficou pra ${optionLabel(opt)}. Já está na agenda dos dois.`);
    } catch (error) {
      await softAlert('Não fechou', (error && error.message) || 'Tenta de novo com internet.');
    }
  };

  const drop = (poll) =>
    updateBag((prev) => ({
      ...prev,
      datePolls: (prev.datePolls || []).map((p) =>
        p.id === poll.id ? { ...p, deleted: true, updatedAt: Date.now() } : p
      ),
    }));

  return (
    <SettingBlock
      icon="calendar-number-outline"
      title="Quando fica bom?"
      text={`Propõe 2 ou 3 dias, ${other.name} vota. Quando bater, fecha e vira plano.`}
    >
      {open.map((poll) => {
        const matches = pollMatches(poll);
        return (
          <View key={poll.id} style={styles.poll}>
            <Celebrate when={matches.length > 0} replayKey={`poll-${poll.id}`} />
            <Text style={styles.pollTitle}>{poll.title}</Text>
            <Text style={styles.meta}>Proposto por {personName(poll.by)}</Text>
            {(poll.options || []).map((o) => {
              const v = poll.votes || {};
              const me = !!(v[who] && v[who].picks && v[who].picks[o.id]);
              const them = !!(v[other.id] && v[other.id].picks && v[other.id].picks[o.id]);
              const both = matches.some((m) => m.id === o.id);
              return (
                <View key={o.id} style={[styles.opt, both && styles.optBoth]}>
                  <Text style={styles.optText}>{optionLabel(o)}</Text>
                  <Text style={styles.meta}>
                    {both
                      ? 'Os dois toparam 💛'
                      : them
                        ? `${other.name} topa`
                        : me
                          ? 'Você topa'
                          : 'Ninguém votou ainda'}
                  </Text>
                  <ChipRow>
                    <Chip label={me ? 'Topo ✓' : 'Topo'} active={me} onPress={() => vote(poll, o.id)} />
                    {both || me ? (
                      <Chip label="Fechar com este" color={colors.roseDark} onPress={() => close(poll, o)} />
                    ) : null}
                  </ChipRow>
                </View>
              );
            })}
            <Button variant="ghost" label="Desistir dessa votação" onPress={() => drop(poll)} />
          </View>
        );
      })}

      <ThemedTextInput
        variant="field"
        style={styles.gap}
        value={title}
        onChangeText={setTitle}
        placeholder="O que vamos fazer? Ex.: cinema"
        accessibilityLabel="Nome do plano pra votar"
      />
      {free.length ? <Text style={styles.step}>Dias que vocês estão livres</Text> : null}
      <ChipRow>
        {free.map((iso) => (
          <Chip key={iso} label={formatLong(iso)} active={picked.includes(iso)} onPress={() => togglePick(iso)} />
        ))}
      </ChipRow>
      <ThemedTextInput
        variant="field"
        style={styles.gap}
        value={custom}
        onChangeText={setCustom}
        placeholder="Outro dia: 2026-12-05 19:30"
        accessibilityLabel="Outra opção de dia e hora"
      />
      <Button style={styles.gap} label="Mandar pra votação" icon="send-outline" onPress={create} />
    </SettingBlock>
  );
}

const styles = themedStyles(() => ({
  gap: { marginTop: space.sm },
  step: { ...type.label, marginTop: space.md, marginBottom: space.xs, color: colors.muted },
  meta: { ...type.meta, marginTop: 2 },
  poll: { marginBottom: space.md },
  pollTitle: { ...type.section },
  opt: {
    marginTop: space.sm,
    padding: space.sm,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.line,
    backgroundColor: colors.card,
  },
  optBoth: { backgroundColor: colors.okSoft },
  optText: { ...type.label },
}));
