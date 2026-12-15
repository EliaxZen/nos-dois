import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { Calendar } from 'react-native-calendars';
import { Ionicons } from '@expo/vector-icons';
import { hapticSelect } from '../lib/haptics';
import { colors, displayFontBold, font, radius, space, themedStyles } from '../theme';
import { useScheme } from '../theme/scheme';
import './calendarLocale';
import { FadeIn, MorphView, PressableScale } from './motion';
import WeekStrip from './WeekStrip';

/** Faixa de 10 dias com alternância para o mês completo. Mesma API do WeekStrip. */
export default function DayPicker({ selected, onSelect, marks = [], weather = {} }) {
  const scheme = useScheme();
  const [month, setMonth] = useState(false);

  const markedDates = useMemo(() => {
    const out = {};
    marks.forEach((iso) => {
      out[iso] = { marked: true, dotColor: colors.roseDark };
    });
    out[selected] = { ...out[selected], selected: true, selectedColor: colors.ink, selectedTextColor: colors.inkOn };
    return out;
    // scheme: as cores das marcas são do tema ativo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [marks, selected, scheme]);

  return (
    <View>
      <View style={styles.bar}>
        <PressableScale
          center
          accessibilityLabel={month ? 'Voltar para a semana' : 'Ver o mês inteiro'}
          accessibilityHint={month ? 'Mostra só os próximos dias' : 'Abre o calendário do mês'}
          accessibilityState={{ expanded: month }}
          onPress={() => {
            hapticSelect();
            setMonth((v) => !v);
          }}
          style={styles.pill}
        >
          <Text style={styles.pillText} maxFontSizeMultiplier={1.3}>
            {month ? 'Ver semana' : 'Ver mês'}
          </Text>
          <Ionicons
            name={month ? 'chevron-up' : 'chevron-down'}
            size={14}
            color={colors.ink}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          />
        </PressableScale>
      </View>

      <MorphView style={styles.morph}>
        {month ? (
          <FadeIn key="month">
            <View style={styles.calendarWrap}>
              <Calendar
                key={scheme}
                current={selected}
                onDayPress={(day) => {
                  if (!day || !day.dateString) return;
                  hapticSelect();
                  onSelect(day.dateString);
                  setMonth(false);
                }}
                markedDates={markedDates}
                theme={{
                  backgroundColor: colors.card,
                  calendarBackground: colors.card,
                  selectedDayBackgroundColor: colors.ink,
                  selectedDayTextColor: colors.inkOn,
                  todayTextColor: colors.roseDark,
                  todayBackgroundColor: colors.blush,
                  arrowColor: colors.ink,
                  monthTextColor: colors.ink,
                  textSectionTitleColor: colors.muted,
                  dayTextColor: colors.ink,
                  textDisabledColor: colors.disabledInk,
                  dotColor: colors.roseDark,
                  selectedDotColor: colors.inkOn,
                  textDayFontFamily: font,
                  textMonthFontFamily: displayFontBold,
                  textDayHeaderFontFamily: font,
                  textDayFontWeight: '700',
                  textDayFontSize: 15,
                  textDayHeaderFontSize: 12,
                  textMonthFontSize: 17,
                }}
              />
            </View>
          </FadeIn>
        ) : (
          <FadeIn key="week">
            <WeekStrip selected={selected} onSelect={onSelect} marks={marks} weather={weather} />
          </FadeIn>
        )}
      </MorphView>
    </View>
  );
}

const styles = themedStyles(() => ({
  bar: { alignItems: 'flex-end', marginBottom: space.xs },
  morph: { overflow: 'hidden' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    minHeight: 36,
    paddingHorizontal: space.md,
    borderRadius: 999,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.line,
  },
  pillText: { fontFamily: font, fontSize: 13, fontWeight: '700', color: colors.ink },
  calendarWrap: {
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.line,
    backgroundColor: colors.card,
    overflow: 'hidden',
    paddingBottom: space.xs,
  },
}));
