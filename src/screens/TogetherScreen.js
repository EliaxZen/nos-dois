import React, { useEffect, useRef, useState } from 'react';
import { Platform, Share, StyleSheet, Text, View } from 'react-native';
import { useApp } from '../context/AppContext';
import { dailyStreak, daysUntil, newCapsule, newList, newMilestone, newWish, nextMilestone } from '../lib/coupleBag';
import { questionForDate } from '../lib/dailyQuestions';
import { todayISO, formatLong, isValidISODate, visibleItems } from '../lib/dates';
import { freeTogetherDays } from '../lib/freeSlots';
import { eventsToIcs } from '../lib/ics';
import { openEventForm } from '../lib/navigate';
import { seasonAccent } from '../lib/seasonTheme';
import { uid } from '../lib/ids';
import { colors, otherPerson, personName, radius, space, type } from '../theme';
import { Screen } from '../ui/layout';
import MemoriesTimeline from '../ui/MemoriesTimeline';
import ThemedTextInput from '../ui/ThemedTextInput';
import { Button, Chip, ChipRow, SettingBlock } from '../ui/primitives';
import { softAlert, softConfirm } from '../ui/softDialogBus';

function Section({ icon = 'heart-outline', title, text, children }) {
  return (
    <SettingBlock icon={icon} title={title} text={text}>
      {children}
    </SettingBlock>
  );
}

export default function TogetherScreen() {
  const { who, events, bag, updateBag } = useApp();
  const other = otherPerson(who);
  const today = todayISO();
  const [answerDraft, setAnswerDraft] = useState('');
  const [listName, setListName] = useState('');
  const [itemDraft, setItemDraft] = useState('');
  const [wishDraft, setWishDraft] = useState('');
  const [capsuleDraft, setCapsuleDraft] = useState('');
  const [capsuleDate, setCapsuleDate] = useState('');
  const [mileTitle, setMileTitle] = useState('');
  const [mileDate, setMileDate] = useState('');
  const prunedInvalid = useRef(false);

  useEffect(() => {
    if (prunedInvalid.current) return;
    const bad = (bag.milestones || []).some((m) => m && !m.deleted && !isValidISODate(m.date));
    if (!bad) return;
    prunedInvalid.current = true;
    updateBag((prev) => ({
      ...prev,
      milestones: (prev.milestones || []).map((m) =>
        m && !m.deleted && !isValidISODate(m.date) ? { ...m, deleted: true, updatedAt: Date.now() } : m
      ),
    }));
  }, [bag.milestones, updateBag]);

  const milestone = nextMilestone(bag.milestones, today);
  const until = milestone ? daysUntil(milestone.date, today) : null;
  // Expande repetições: plano semanal/fim de semana também ocupa o dia.
  const freeDays = freeTogetherDays(visibleItems(events), today, 10).slice(0, 4);
  const season = seasonAccent(bag.seasonTheme);
  const qText = (bag.dailyQ && bag.dailyQ.date === today && bag.dailyQ.question) || questionForDate(today);
  // dailyQ (formato antigo, só hoje) entra por baixo do dailyLog pra não perder resposta de versão velha
  const legacy = (bag.dailyQ && bag.dailyQ.date === today && bag.dailyQ.answers) || {};
  const todayLog = { ...legacy, ...((bag.dailyLog || {})[today] || {}) };
  const myAnswer = todayLog[who];
  const theirAnswer = todayLog[other.id];
  const bothAnswered = !!(myAnswer && theirAnswer);
  const streak = dailyStreak({ ...(bag.dailyLog || {}), [today]: todayLog }, today);
  const matches = Object.entries(bag.ideaVotes || {})
    .filter(([, v]) => v && v.elias === 'like' && v.erica === 'like')
    .map(([key]) => key);

  const saveMilestone = async () => {
    if (!mileTitle.trim() || !mileDate.trim()) {
      await softAlert('Falta um pouco', 'Coloca um nome e a data (AAAA-MM-DD).');
      return;
    }
    if (!isValidISODate(mileDate.trim())) {
      await softAlert('Data estranha', 'Usa o formato AAAA-MM-DD com um dia que existe de verdade.');
      return;
    }
    await updateBag((prev) => ({
      ...prev,
      milestones: [...(prev.milestones || []), newMilestone({ title: mileTitle.trim(), date: mileDate.trim() })],
    }));
    setMileTitle('');
    setMileDate('');
  };

  const removeMilestone = async (id) => {
    const ok = await softConfirm('Tirar essa data?', 'Some do countdown dos dois.', {
      confirmLabel: 'Tirar',
      destructive: true,
    });
    if (ok !== 'confirm') return;
    await updateBag((prev) => ({
      ...prev,
      milestones: (prev.milestones || []).map((m) =>
        m.id === id ? { ...m, deleted: true, updatedAt: Date.now() } : m
      ),
    }));
  };

  const toggleItem = async (listId, itemId) => {
    await updateBag((prev) => ({
      ...prev,
      lists: (prev.lists || []).map((list) => {
        if (list.id !== listId) return list;
        return {
          ...list,
          updatedAt: Date.now(),
          items: (list.items || []).map((item) =>
            item.id === itemId ? { ...item, done: !item.done, updatedAt: Date.now() } : item
          ),
        };
      }),
    }));
  };

  const addListItem = async (listId, text) => {
    if (!text.trim()) return;
    await updateBag((prev) => ({
      ...prev,
      lists: (prev.lists || []).map((list) => {
        if (list.id !== listId) return list;
        return {
          ...list,
          updatedAt: Date.now(),
          items: [...(list.items || []), { id: uid(), text: text.trim(), done: false, by: who, updatedAt: Date.now() }],
        };
      }),
    }));
  };

  const addWish = async () => {
    if (!wishDraft.trim()) {
      await softAlert('Falta o desejo', 'Escreve o que vocês querem viver ou ganhar.');
      return;
    }
    await updateBag((prev) => ({
      ...prev,
      wishlist: [...(prev.wishlist || []), newWish({ title: wishDraft.trim() })],
    }));
    setWishDraft('');
  };

  const addCapsule = async () => {
    if (!capsuleDraft.trim() || !capsuleDate.trim()) {
      await softAlert('Falta um pouco', 'Escreve o bilhete e a data de abrir (AAAA-MM-DD).');
      return;
    }
    if (!isValidISODate(capsuleDate.trim())) {
      await softAlert('Data estranha', 'Usa o formato AAAA-MM-DD com um dia que existe de verdade.');
      return;
    }
    await updateBag((prev) => ({
      ...prev,
      capsules: [
        ...(prev.capsules || []),
        newCapsule({ from: who, unlockDate: capsuleDate.trim(), text: capsuleDraft.trim() }),
      ],
    }));
    setCapsuleDraft('');
    setCapsuleDate('');
    await softAlert('Cápsula guardada', 'O outro só lê no dia combinado.');
  };

  const answerDaily = async (text) => {
    const answerText = text.trim();
    if (!answerText) {
      await softAlert('Falta a resposta', 'Escreve qualquer coisinha — só revela quando os dois responderem.');
      return false;
    }
    await updateBag((prev) => {
      const answer = { text: answerText, at: Date.now() };
      const base =
        prev.dailyQ && prev.dailyQ.date === today
          ? prev.dailyQ
          : { date: today, question: qText, answers: {}, updatedAt: Date.now() };
      return {
        ...prev,
        dailyQ: {
          ...base,
          question: qText,
          updatedAt: Date.now(),
          answers: { ...(base.answers || {}), [who]: answer },
        },
        dailyLog: {
          ...(prev.dailyLog || {}),
          [today]: { ...((prev.dailyLog || {})[today] || {}), [who]: answer },
        },
      };
    });
    return true;
  };

  const exportIcs = async () => {
    if (!(events || []).some((e) => e && e.date && !e.privateDraft)) {
      await softAlert('Agenda vazia', 'Combina um plano primeiro — aí dá pra exportar.');
      return;
    }
    const body = eventsToIcs(events);
    // Web: navegador de desktop não tem Share — baixa o arquivo direto.
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      try {
        const url = URL.createObjectURL(new Blob([body], { type: 'text/calendar' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = 'nos-dois.ics';
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        return;
      } catch (_error) {
        // cai no Share abaixo
      }
    }
    try {
      await Share.share({ message: body, title: 'Nós Dois.ics' });
    } catch (_error) {
      await softAlert('Não exportou', 'Tenta de novo — ou copia a agenda de outro jeito.');
    }
  };

  return (
    <Screen scroll>
      <Text style={styles.lead}>Listas, datas, cápsulas e mais, tudo no mesmo cantinho.</Text>

      <Section
        icon="hourglass-outline"
        title="Contagem regressiva"
        text={
          milestone
            ? until === 0
              ? `É hoje: ${milestone.title}`
              : until > 0
                ? `${until === 1 ? 'Falta 1 dia' : `Faltam ${until} dias`} · ${milestone.title}`
                : `${milestone.title} · ${formatLong(milestone.date)}`
            : 'Marca uma data importante dos dois: aniversário, viagem, reencontro.'
        }
      >
        <ThemedTextInput
          variant="field"
          style={styles.inputGap}
          placeholder="Ex.: Nosso aniversário"
          accessibilityLabel="Nome da data"
          value={mileTitle}
          onChangeText={setMileTitle}
          placeholderTextColor={colors.muted}
        />
        <ThemedTextInput
          variant="field"
          style={styles.inputGap}
          placeholder="AAAA-MM-DD"
          accessibilityLabel="Data, no formato ano, mês e dia"
          value={mileDate}
          onChangeText={setMileDate}
          placeholderTextColor={colors.muted}
          autoCapitalize="none"
          keyboardType="numbers-and-punctuation"
          maxLength={10}
        />
        <Button style={styles.btnGap} label="Guardar data" icon="calendar-outline" onPress={saveMilestone} />
        {(bag.milestones || []).some((m) => m && !m.deleted) ? (
          <Text style={styles.meta}>{Platform.OS === 'web' ? 'Clique' : 'Toque'} numa data pra tirar.</Text>
        ) : null}
        {(bag.milestones || [])
          .filter((m) => m && !m.deleted)
          .sort((a, b) => String(a.date).localeCompare(String(b.date)))
          .map((m) => (
            <Chip
              key={m.id}
              label={`${isValidISODate(m.date) ? formatLong(m.date) : m.date} · ${m.title}`}
              onPress={() => removeMilestone(m.id)}
              color={colors.rose}
            />
          ))}
      </Section>

      <Section
        icon="sunny-outline"
        title="Estamos livres?"
        text="Próximos dias sem plano dos dois. Toque num dia para combinar."
      >
        <ChipRow>
          {freeDays.length ? (
            freeDays.map((iso) => (
              <Chip
                key={iso}
                label={formatLong(iso)}
                onPress={() => openEventForm({ ideaDate: iso })}
                color={colors.teal}
              />
            ))
          ) : (
            <Text style={styles.meta}>Agenda cheia — que luxo.</Text>
          )}
        </ChipRow>
      </Section>

      <Section
        icon="wine-outline"
        title={`Encontro a dois · meta ${bag.dateNight?.perWeek || 1}x/semana`}
        text="Quantos programas juntos por semana?"
      >
        <ChipRow>
          {[1, 2, 3].map((n) => (
            <Chip
              key={n}
              label={`${n}x`}
              active={(bag.dateNight?.perWeek || 1) === n}
              onPress={() => updateBag((prev) => ({ ...prev, dateNight: { perWeek: n, updatedAt: Date.now() } }))}
              color={colors.rose}
            />
          ))}
        </ChipRow>
      </Section>

      <Section icon="chatbubble-ellipses-outline" title="Pergunta do dia" text={qText}>
        <Text style={styles.streak} accessibilityLabel={streak ? `Sequência de ${streak} dias` : 'Sem sequência ainda'}>
          {streak
            ? `🔥 ${streak} ${streak === 1 ? 'dia seguido' : 'dias seguidos'} respondendo juntos`
            : 'Respondam no mesmo dia pra começar uma sequência.'}
        </Text>
        {myAnswer ? (
          <Text style={styles.meta}>Você: {myAnswer.text}</Text>
        ) : (
          <View>
            <ThemedTextInput
              variant="field"
              style={styles.inputGap}
              placeholder="Sua resposta…"
              accessibilityLabel="Sua resposta da pergunta do dia"
              value={answerDraft}
              onChangeText={setAnswerDraft}
              placeholderTextColor={colors.muted}
            />
            <Button
              style={styles.btnGap}
              label="Responder"
              onPress={async () => {
                if (await answerDaily(answerDraft)) setAnswerDraft('');
              }}
            />
          </View>
        )}
        {bothAnswered ? (
          <Text style={styles.reveal}>
            {other.name}: {theirAnswer.text}
          </Text>
        ) : myAnswer ? (
          <Text style={styles.meta}>Esperando {other.name} responder pra revelar.</Text>
        ) : null}
      </Section>

      <Section icon="list-outline" title="Listas a dois" text="Mercado, filmes, afazeres…">
        <ThemedTextInput
          variant="field"
          style={styles.inputGap}
          placeholder="Nome da lista"
          accessibilityLabel="Nome da lista nova"
          value={listName}
          onChangeText={setListName}
          placeholderTextColor={colors.muted}
        />
        <Button
          style={styles.btnGap}
          label="Nova lista"
          icon="list-outline"
          variant="outline"
          onPress={async () => {
            const title = listName.trim() || 'Lista nossa';
            await updateBag((prev) => ({
              ...prev,
              lists: [...(prev.lists || []), newList({ title })],
            }));
            setListName('');
          }}
        />
        <ThemedTextInput
          variant="field"
          style={styles.inputGap}
          placeholder="Item pra marcar na lista…"
          accessibilityLabel="Item novo pra lista"
          value={itemDraft}
          onChangeText={setItemDraft}
          placeholderTextColor={colors.muted}
        />
        {(bag.lists || []).map((list) => (
          <View key={list.id} style={styles.card}>
            <Text style={styles.cardTitle}>{list.title}</Text>
            {(list.items || []).map((item) => (
              <Chip
                key={item.id}
                label={`${item.done ? '✓ ' : ''}${item.text}`}
                active={!!item.done}
                onPress={() => toggleItem(list.id, item.id)}
                color={colors.gold}
              />
            ))}
            <Button
              style={styles.btnGap}
              label="Adicionar item nesta lista"
              icon="add"
              variant="outline"
              onPress={async () => {
                const text = itemDraft.trim();
                if (!text) {
                  await softAlert('Escreve o item', 'Usa o campo “Item pra marcar” acima.');
                  return;
                }
                await addListItem(list.id, text);
                setItemDraft('');
              }}
            />
          </View>
        ))}
      </Section>

      <Section
        icon="star-outline"
        title="Desejos"
        text="Lugares e coisas que vocês querem viver. O outro vê tudo aqui."
      >
        <ThemedTextInput
          variant="field"
          style={styles.inputGap}
          placeholder="Ex.: jantar no italiano"
          accessibilityLabel="Desejo novo"
          value={wishDraft}
          onChangeText={setWishDraft}
          placeholderTextColor={colors.muted}
        />
        <Button
          style={styles.btnGap}
          label="Adicionar desejo"
          icon="star-outline"
          variant="outline"
          onPress={addWish}
        />
        {(bag.wishlist || []).map((item) => (
          <Chip
            key={item.id}
            label={item.title}
            active={!!item.done}
            onPress={() =>
              updateBag((prev) => ({
                ...prev,
                wishlist: (prev.wishlist || []).map((w) =>
                  w.id === item.id ? { ...w, done: !w.done, updatedAt: Date.now() } : w
                ),
              }))
            }
            color={colors.lilac}
          />
        ))}
      </Section>

      <Section
        icon="heart-circle-outline"
        title="Ideias que os dois curtiram"
        text="Quando os dois curtem a ideia do dia na Home, ela aparece aqui."
      >
        {matches.length ? (
          matches.map((key) => (
            <Button
              style={styles.btnGap}
              key={key}
              label={`Combinar: ${key}`}
              variant="outline"
              onPress={() => openEventForm({ ideaTitle: key })}
            />
          ))
        ) : (
          <Text style={styles.meta}>Nenhuma ainda. Curtam a ideia do dia na Home.</Text>
        )}
      </Section>

      <Section icon="mail-outline" title="Cápsula do tempo" text="Um bilhete que o outro só lê na data marcada.">
        <ThemedTextInput
          variant="field"
          style={styles.inputGap}
          placeholder="Pro futuro…"
          accessibilityLabel="Bilhete da cápsula"
          value={capsuleDraft}
          onChangeText={setCapsuleDraft}
          multiline
          placeholderTextColor={colors.muted}
        />
        <ThemedTextInput
          variant="field"
          style={styles.inputGap}
          placeholder="Abrir em AAAA-MM-DD"
          accessibilityLabel="Data de abrir a cápsula, no formato ano, mês e dia"
          value={capsuleDate}
          onChangeText={setCapsuleDate}
          keyboardType="numbers-and-punctuation"
          maxLength={10}
          autoCapitalize="none"
          placeholderTextColor={colors.muted}
        />
        <Button style={styles.btnGap} label="Lacrar cápsula" icon="mail-outline" onPress={addCapsule} />
        {(bag.capsules || []).map((cap) => {
          const unlocked = String(cap.unlockDate) <= today;
          return (
            <View key={cap.id} style={styles.card}>
              <Text style={styles.cardTitle}>
                {unlocked ? 'Aberta' : 'Lacrada'} · {formatLong(cap.unlockDate)}
              </Text>
              <Text style={styles.meta}>
                {unlocked || cap.from === who ? cap.text : `De ${personName(cap.from)} — ainda não é hora.`}
              </Text>
            </View>
          );
        })}
      </Section>

      <Section
        icon="time-outline"
        title="Nossas memórias"
        text="Tudo que vocês já viveram, do mais recente pro mais antigo."
      >
        <MemoriesTimeline events={events} today={today} />
      </Section>

      <Section icon="color-palette-outline" title="Tema da estação" text={`Agora: ${season.label}`}>
        <ChipRow>
          {['auto', 'summer', 'autumn', 'winter', 'spring', 'anniversary'].map((key) => (
            <Chip
              key={key}
              label={key === 'auto' ? 'auto' : seasonAccent(key).label}
              active={(bag.seasonTheme || 'auto') === key}
              onPress={() => updateBag((prev) => ({ ...prev, seasonTheme: key, seasonUpdatedAt: Date.now() }))}
              color={colors.rose}
            />
          ))}
        </ChipRow>
      </Section>

      <Section
        icon="download-outline"
        title="Exportar agenda"
        text="Gera um arquivo .ics pra backup ou para outro calendário."
      >
        <Button
          style={styles.btnGap}
          label="Compartilhar .ics"
          icon="download-outline"
          variant="outline"
          onPress={exportIcs}
        />
      </Section>

      <View style={{ height: space.lg }} />
      <Button
        style={styles.btnGap}
        label="Limpar listas concluídas"
        icon="checkmark-done-outline"
        variant="outline"
        onPress={async () => {
          const ok = await softConfirm('Limpar itens feitos?', 'Só tira o que já está marcado.', {
            confirmLabel: 'Limpar',
            destructive: true,
          });
          if (ok !== 'confirm') return;
          await updateBag((prev) => ({
            ...prev,
            lists: (prev.lists || []).map((list) => ({
              ...list,
              updatedAt: Date.now(),
              items: (list.items || []).filter((item) => !item.done),
            })),
          }));
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  lead: { ...type.bodyMuted, marginTop: space.sm, marginBottom: space.xs },
  inputGap: { marginTop: space.md },
  btnGap: { marginTop: space.md },
  meta: { ...type.meta, marginTop: space.sm },
  streak: { ...type.label, color: colors.ink, marginTop: space.sm },
  reveal: { ...type.body, marginTop: space.sm, color: colors.roseDark, fontWeight: '600' },
  card: {
    marginTop: space.md,
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: colors.soft,
    gap: space.sm,
  },
  cardTitle: { ...type.label, color: colors.ink },
});
