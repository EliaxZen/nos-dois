import React, { useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useApp } from '../context/AppContext';
import { CITIES } from '../lib/extras';
import { lookupCep, requestPreciseLocation } from '../lib/location';
import { REPEAT_OPTIONS, WEEKEND_OPTIONS } from '../lib/options';
import { colors, font, otherPerson, personName } from '../theme';
import { Screen, useLayout } from '../ui/layout';
import { FadeIn, HeartLoader } from '../ui/motion';
import { Avatar, Button, Chip, ChipRow, CoupleAvatars, SettingBlock } from '../ui/primitives';

function formatCep(value) {
  const digits = String(value || '').replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}

export default function SettingsScreen({ navigation }) {
  const { who, coupleCode, synced, leaveCouple, chooseWho, city, setCity, prefs, patchPrefs, resyncNow, resetCoupleCode } = useApp();
  const { compact, titleSize } = useLayout();
  const other = otherPerson(who);
  const [copied, setCopied] = useState(false);
  const [cep, setCep] = useState(prefs.cep || '');
  const [locating, setLocating] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [resetting, setResetting] = useState(false);

  const copy = async () => {
    try {
      await Clipboard.setStringAsync(coupleCode || '');
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch (error) {
      Alert.alert('Não copiou', 'Anota o código que está na tela.');
    }
  };

  const leave = () => {
    Alert.alert('Sair deste espaço?', 'A agenda continua no outro celular. É só entrar de novo com o mesmo código.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Sair',
        style: 'destructive',
        onPress: async () => {
          try {
            await leaveCouple();
          } catch (error) {
            Alert.alert('Não saiu', 'Fecha e abre o app se isso continuar.');
          }
        },
      },
    ]);
  };

  const resync = async () => {
    if (syncing) return;
    setSyncing(true);
    try {
      await resyncNow();
      Alert.alert('Agenda conferida', 'Os dois celulares devem ver os mesmos planos em alguns segundos.');
    } catch (error) {
      Alert.alert('Não sincronizou', 'Confere a internet e tenta de novo.');
    } finally {
      setSyncing(false);
    }
  };

  const resetCode = () => {
    Alert.alert(
      'Gerar um código novo?',
      'O código atual não expira. O novo leva os planos deste celular. No outro: Sair do espaço e entrar com o código novo.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Gerar novo',
          onPress: async () => {
            if (resetting) return;
            setResetting(true);
            try {
              const next = await resetCoupleCode();
              Alert.alert('Código novo', `Manda ${next} para o outro celular entrar de novo.`);
            } catch (error) {
              Alert.alert('Não resetou', 'Tenta de novo com internet.');
            } finally {
              setResetting(false);
            }
          },
        },
      ]
    );
  };

  return (
    <Screen scroll>
      <FadeIn>
        <View style={styles.head}>
          <CoupleAvatars size={48} />
          <Text style={[styles.title, { fontSize: titleSize, lineHeight: titleSize + 6 }]}>Vocês dois</Text>
          <Text style={styles.sub}>
            Este celular é o do {personName(who)}. Manda o código para {other.name} entrar no mesmo cantinho.
          </Text>
        </View>
      </FadeIn>

      <View style={styles.who}>
        <Avatar personId={who} size={36} />
        <Text style={styles.whoText} numberOfLines={2}>{personName(who)} neste aparelho</Text>
      </View>

      <View style={styles.codeBox}>
        <Text style={styles.codeLabel}>código do casal</Text>
        <Text style={[styles.code, compact && styles.codeCompact]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
          {coupleCode}
        </Text>
        <Text style={styles.codeHint}>Não expira · {synced ? 'sincronizado agora' : 'sem internet agora'}</Text>
      </View>
      <View style={{ height: 10 }} />
      <Button label={copied ? 'Código copiado' : 'Copiar código'} icon={copied ? 'checkmark' : 'copy-outline'} variant="outline" onPress={copy} />
      <Button
        label={syncing ? 'juntando as agendas…' : 'Sincronizar agora'}
        icon="sync-outline"
        variant="outline"
        loading={syncing}
        onPress={resync}
      />
      <Button
        label={resetting ? 'trocando o código…' : 'Gerar novo código'}
        icon="refresh-outline"
        variant="outline"
        loading={resetting}
        onPress={resetCode}
      />

      <SettingBlock
        icon="partly-sunny-outline"
        title="Cidade do clima"
        text={
          prefs.lat != null
            ? `${city}${prefs.uf ? ` · ${prefs.uf}` : ''} · localização precisa`
            : 'CEP, GPS ou uma cidade da lista. O clima, o ar e o sol usam isso.'
        }
      >
        <TextInput
          value={formatCep(cep)}
          onChangeText={setCep}
          placeholder="CEP, ex. 01310-100"
          keyboardType="number-pad"
          maxLength={9}
          style={styles.input}
        />
        <ChipRow style={styles.cepActions}>
          <Chip
            full
            label="Buscar CEP"
            onPress={async () => {
              try {
                const place = await lookupCep(cep);
                setCity(place.name);
                patchPrefs({
                  cep: place.cep,
                  uf: place.uf,
                  lat: place.lat,
                  lon: place.lon,
                  placeSource: 'cep',
                });
              } catch (error) {
                Alert.alert('CEP não achou', (error && error.message) || 'Confere os 8 números.');
              }
            }}
            color={colors.teal}
          />
          <Chip
            full
            label={locating ? 'achando…' : 'Usar minha localização'}
            onPress={async () => {
              if (locating) return;
              setLocating(true);
              try {
                const place = await Promise.race([
                  requestPreciseLocation(),
                  new Promise((resolve) => setTimeout(() => resolve(null), 14000)),
                ]);
                if (!place) {
                  Alert.alert('Sem localização', 'Libera o GPS nas permissões do celular.');
                  return;
                }
                setCity(place.name);
                patchPrefs({
                  lat: place.lat,
                  lon: place.lon,
                  uf: place.uf,
                  placeSource: 'gps',
                });
              } catch (error) {
                Alert.alert('Sem localização', 'Tenta de novo ou usa o CEP.');
              } finally {
                setLocating(false);
              }
            }}
            color={colors.rose}
          />
        </ChipRow>
        {locating ? (
          <View style={styles.locatingRow}>
            <HeartLoader size={12} />
            <Text style={styles.locatingText}>olhando o mapa com carinho…</Text>
          </View>
        ) : null}
        <ChipRow style={styles.chips}>
          {CITIES.map((item) => (
            <Chip
              key={item.name}
              label={item.name}
              active={city === item.name}
              onPress={() => {
                try {
                  setCity(item.name);
                  patchPrefs({
                    lat: item.lat,
                    lon: item.lon,
                    uf: item.uf,
                    placeSource: 'manual',
                  });
                } catch (error) {
                  // cidade fica a anterior
                }
              }}
              color={colors.teal}
            />
          ))}
        </ChipRow>
      </SettingBlock>

      <SettingBlock icon="sunny-outline" title="O que conta como fim de semana" text="Sexta entra se vocês já começam o rolê nela.">
        <ChipRow style={styles.chips}>
          {WEEKEND_OPTIONS.map((item) => (
            <Chip
              key={item.id}
              label={item.label}
              active={prefs.weekendStart === item.id}
              onPress={() => patchPrefs({ weekendStart: item.id })}
              color={colors.rose}
            />
          ))}
        </ChipRow>
      </SettingBlock>

      <SettingBlock icon="refresh-outline" title="Padrão ao criar um plano" text="Repetição e pra quem. Cada plano ainda pode mudar.">
        <ChipRow style={styles.chips}>
          {REPEAT_OPTIONS.map((item) => (
            <Chip
              key={item.id}
              label={item.label}
              active={prefs.defaultRepeat === item.id}
              onPress={() => patchPrefs({ defaultRepeat: item.id })}
              color={colors.teal}
            />
          ))}
        </ChipRow>
        <ChipRow style={styles.chips}>
          <Chip label="Nós dois" active={prefs.defaultForWho === 'ambos'} onPress={() => patchPrefs({ defaultForWho: 'ambos' })} color={colors.gold} />
          <Chip label="Elias" active={prefs.defaultForWho === 'elias'} onPress={() => patchPrefs({ defaultForWho: 'elias' })} color={colors.lilac} />
          <Chip label="Érica" active={prefs.defaultForWho === 'erica'} onPress={() => patchPrefs({ defaultForWho: 'erica' })} color={colors.rose} />
        </ChipRow>
      </SettingBlock>

      <SettingBlock icon="notifications-outline" title="Lembrete padrão" text={`Aviso às ${prefs.notifyHour}. Vale para planos novos.`}>
        <ChipRow style={styles.chips}>
          <Chip label="2 dias antes" active={!!prefs.notifyTwoDaysBefore} onPress={() => patchPrefs({ notifyTwoDaysBefore: !prefs.notifyTwoDaysBefore })} />
          <Chip label="1 dia antes" active={!!prefs.notifyDayBefore} onPress={() => patchPrefs({ notifyDayBefore: !prefs.notifyDayBefore })} />
          <Chip label="No dia" active={!!prefs.notifyOnDay} onPress={() => patchPrefs({ notifyOnDay: !prefs.notifyOnDay })} color={colors.rose} />
          <Chip label="No horário" active={!!prefs.notifyAtTime} onPress={() => patchPrefs({ notifyAtTime: !prefs.notifyAtTime })} />
        </ChipRow>
        <ChipRow style={styles.chips}>
          {['08:00', '10:00', '12:00', '18:00', '20:00'].map((hour) => (
            <Chip
              key={hour}
              label={hour}
              active={prefs.notifyHour === hour}
              onPress={() => patchPrefs({ notifyHour: hour })}
            />
          ))}
        </ChipRow>
      </SettingBlock>

      <SettingBlock
        icon="heart-outline"
        title="Como funciona"
        text="O código do casal não expira e não muda sozinho. O que um coloca, o outro vê em alguns segundos. Lembrete fica neste celular."
      />
      <View style={{ height: 10 }} />
      <Button
        label="Abrir o guia do app"
        icon="information-circle-outline"
        variant="outline"
        onPress={() => navigation.navigate('Info')}
      />

      <View style={{ height: 18 }} />
      <Button
        label={`Passar este celular para ${other.name}`}
        variant="outline"
        onPress={() => {
          chooseWho(who === 'elias' ? 'erica' : 'elias').catch(() => {});
        }}
      />
      <Button label="Sair do espaço" variant="ghost" onPress={leave} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { paddingTop: 8, paddingBottom: 8 },
  title: { marginTop: 12, fontWeight: '700', color: colors.ink, fontFamily: font },
  sub: { marginTop: 8, color: colors.muted, lineHeight: 22, fontFamily: font },
  who: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  whoText: { color: colors.ink, fontWeight: '700', fontFamily: font, flex: 1, minWidth: 0 },
  codeBox: {
    marginTop: 18,
    backgroundColor: colors.teal,
    borderRadius: 24,
    padding: 22,
    alignItems: 'center',
  },
  codeLabel: { color: '#D7E8E6', fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', fontSize: 12, fontFamily: font },
  code: { marginTop: 8, color: colors.white, fontSize: 34, fontWeight: '700', letterSpacing: 3, fontFamily: font, textAlign: 'center' },
  codeCompact: { fontSize: 28, letterSpacing: 2 },
  codeHint: { marginTop: 8, color: '#D7E8E6', fontFamily: font, textAlign: 'center' },
  card: {
    marginTop: 16,
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: { fontWeight: '700', color: colors.ink, marginBottom: 6, fontFamily: font },
  cardText: { color: colors.muted, lineHeight: 20, fontFamily: font },
  chips: { marginTop: 10 },
  cepActions: { marginTop: 8 },
  locatingRow: { marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 8 },
  locatingText: { color: colors.muted, fontFamily: font, flex: 1, flexShrink: 1 },
  input: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.soft,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: font,
    color: colors.ink,
  },
});
