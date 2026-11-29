import React from 'react';
import { FlexWidget, TextWidget } from 'react-native-android-widget';

const INK = '#1B1B1F';
const CREAM = '#FFF4E0';
const CORAL = '#FF6B57';
const COBALT = '#2F4BFF';

function when(p, today) {
  return `${p.date === today ? 'Hoje' : 'Amanhã'}${p.time ? ` ${p.time}` : ''}`;
}

function countdown(m) {
  if (m.days > 0) return `${m.days} dias · ${m.title}`;
  if (m.days === 0) return `Hoje: ${m.title}`;
  return `${m.title} (${-m.days}d atrás)`;
}

export function renderHoje(view) {
  const plans = view ? view.plans : [];
  const m = view && view.milestone && view.milestone.days !== null ? view.milestone : null;
  const empty = !view || (!plans.length && !m);
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: 'nosdois://home' }}
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: CREAM,
        borderColor: INK,
        borderWidth: 3,
        borderRadius: 16,
        padding: 12,
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <TextWidget text="Hoje a dois" style={{ fontSize: 14, fontWeight: '700', color: CORAL }} />
      {empty ? (
        <TextWidget text="Abra o app pra sincronizar" style={{ fontSize: 14, color: INK }} />
      ) : (
        <FlexWidget style={{ flexDirection: 'column', width: 'match_parent' }}>
          {plans.length ? (
            plans.map((p, i) => (
              <TextWidget
                key={i}
                maxLines={1}
                truncate="END"
                text={`${when(p, view.today)} · ${p.title}`}
                style={{ fontSize: 14, color: INK }}
              />
            ))
          ) : (
            <TextWidget text="Nada marcado por enquanto" style={{ fontSize: 14, color: INK }} />
          )}
        </FlexWidget>
      )}
      {m ? (
        <TextWidget
          maxLines={1}
          truncate="END"
          text={countdown(m)}
          style={{ fontSize: 13, fontWeight: '700', color: COBALT }}
        />
      ) : null}
    </FlexWidget>
  );
}
