import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { useApp } from '../context/AppContext';
import { formatLong, todayISO } from '../lib/dates';
import { flattenSections, groupPlans } from '../lib/plansList';
import { viewEvent } from '../lib/navigate';
import { colors, space, themedStyles, type } from '../theme';
import { useScheme } from '../theme/scheme';
import ThemedTextInput from '../ui/ThemedTextInput';
import { Screen } from '../ui/layout';
import { FadeIn, ListEnter } from '../ui/motion';
import { Chip, ChipRow, EmptyState, EventCard } from '../ui/primitives';

const FILTERS = [
  { id: 'upcoming', label: 'Próximos' },
  { id: 'past', label: 'Passados' },
  { id: 'all', label: 'Todos' },
];

const EMPTY = {
  upcoming: ['Nada por vir', 'Quando vocês combinarem algo, aparece aqui.'],
  past: ['Ainda sem lembranças', 'Os planos que já passaram ficam guardados aqui.'],
  all: ['Nenhum plano ainda', 'Combinem o primeiro na Home — ele fica guardado aqui.'],
};

/** Arquivo do casal: tudo o que já combinaram, por mês, com busca. Toque abre o detalhe. */
export default function PlansScreen() {
  useScheme();
  const { events, markEventSeen } = useApp();
  const [filter, setFilter] = useState('upcoming');
  const [query, setQuery] = useState('');
  const today = todayISO();

  const rows = useMemo(
    () => flattenSections(groupPlans(events, { filter, query, today })),
    [events, filter, query, today]
  );

  const renderItem = useCallback(
    ({ item, index }) => {
      if (item.type === 'header') {
        return (
          <Text style={styles.month} accessibilityRole="header">
            {item.title.charAt(0).toUpperCase() + item.title.slice(1)} · {item.count}
          </Text>
        );
      }
      const { event } = item;
      const past = event.date < today;
      const body = (
        <View style={[styles.item, past && styles.past]}>
          <Text style={styles.day}>{formatLong(event.date)}</Text>
          <EventCard
            item={event}
            onPress={(rect) => {
              markEventSeen(event.id).catch(() => {});
              viewEvent(event, rect);
            }}
          />
        </View>
      );
      // só os primeiros itens animam a entrada: lista longa não paga o custo
      return index < 8 ? <ListEnter index={index}>{body}</ListEnter> : body;
    },
    [markEventSeen, today]
  );

  const [title, text] = query
    ? ['Nada com essa busca', 'Tenta outra palavra do título, lugar ou anotação.']
    : EMPTY[filter];

  return (
    <Screen>
      <FadeIn>
        <ThemedTextInput
          variant="field"
          placeholder="Buscar plano, lugar ou anotação…"
          accessibilityLabel="Buscar nos planos"
          value={query}
          onChangeText={setQuery}
          placeholderTextColor={colors.muted}
          returnKeyType="search"
          style={styles.search}
        />
        <ChipRow columns={3}>
          {FILTERS.map((f) => (
            <Chip key={f.id} label={f.label} active={filter === f.id} onPress={() => setFilter(f.id)} />
          ))}
        </ChipRow>
      </FadeIn>
      <FlatList
        data={rows}
        keyExtractor={(row) => row.key}
        renderItem={renderItem}
        initialNumToRender={10}
        windowSize={7}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={<EmptyState icon="albums-outline" title={title} text={text} />}
      />
    </Screen>
  );
}

const styles = themedStyles(() => ({
  search: { marginBottom: space.sm },
  list: { paddingBottom: space.xl * 2, gap: space.xs },
  month: { ...type.title, fontSize: 18, marginTop: space.lg, marginBottom: space.xs },
  item: { marginTop: space.xs },
  past: { opacity: 0.82 },
  day: { ...type.caption, color: colors.muted, marginBottom: 2 },
}));
