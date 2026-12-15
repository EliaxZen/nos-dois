import React from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { openEventForm } from '../../lib/navigate';
import { colors, radius, space, themedStyles, type } from '../../theme';
import { PressableScale } from '../motion';

const tapVerb = Platform.OS === 'web' ? 'Clique' : 'Toque';

export default function IdeaVote({ who, ideaTitle, ideaVote, selected, onVote }) {
  return (
    <View style={styles.voteRow}>
      <Text style={styles.voteTitle}>Curtiu a ideia de hoje?</Text>
      <View style={styles.actions}>
        {[
          ['like', 'Curtir'],
          ['pass', 'Passar'],
        ].map(([choice, label]) => {
          const on = !!ideaVote && ideaVote[who] === choice;
          return (
            <PressableScale
              key={choice}
              style={[styles.voteBtn, on && styles.voteBtnOn]}
              accessibilityLabel={`${label} a ideia ${ideaTitle}`}
              accessibilityState={{ selected: on }}
              onPress={() => onVote(choice)}
            >
              <Text style={[styles.voteText, on && styles.voteTextOn]}>{label}</Text>
            </PressableScale>
          );
        })}
      </View>
      {ideaVote && ideaVote.elias === 'like' && ideaVote.erica === 'like' ? (
        <Pressable
          accessibilityRole="button"
          accessibilityHint="Abre o formulário com a ideia"
          onPress={() => openEventForm({ ideaTitle, ideaDate: selected })}
          style={styles.matchBtn}
        >
          <Text style={styles.matchLink}>Os dois curtiram! {tapVerb} aqui pra combinar.</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = themedStyles(() => ({
  voteRow: {
    backgroundColor: colors.blush,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.line,
    padding: space.lg,
    marginTop: space.sm,
    marginBottom: space.sm,
    gap: space.md,
  },
  voteTitle: { ...type.label, color: colors.ink },
  actions: { flexDirection: 'row', gap: space.sm, justifyContent: 'flex-end' },
  voteBtn: {
    backgroundColor: colors.card,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.line,
    paddingHorizontal: space.lg,
    minHeight: 44,
    justifyContent: 'center',
  },
  voteBtnOn: { backgroundColor: colors.ink },
  voteText: { ...type.chip, color: colors.ink, fontWeight: '800' },
  voteTextOn: { color: colors.inkOn },
  matchBtn: { minHeight: 44, justifyContent: 'center' },
  matchLink: { ...type.label, color: colors.roseDark, textDecorationLine: 'underline' },
}));
