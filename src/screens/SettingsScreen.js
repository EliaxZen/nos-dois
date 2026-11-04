import React, { useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useApp } from '../context/AppContext';
import { CITIES } from '../lib/extras';
import { openInfo } from '../lib/navigate';
import { lookupCep, requestPreciseLocation } from '../lib/location';
import { REPEAT_OPTIONS, WEEKEND_OPTIONS } from '../lib/options';
import { colors, otherPerson, personName, radius, space, type } from '../theme';
import { Screen, useLayout } from '../ui/layout';
import { FadeIn, HeartLoader } from '../ui/motion';
import NativePicker from '../ui/NativePicker';
import NativeSwitchRow from '../ui/NativeSwitchRow';
import { Avatar, Button, Chip, ChipRow, CoupleAvatars, SettingBlock } from '../ui/primitives';

function formatCep(value) {
  const digits = String(value || '').replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}

function GroupLabel({ children }) {
  return <Text style={styles.groupLabel}>{children}</Text>;
}

export default function SettingsScreen() {
  const { who, coupleCode, synced, leaveCouple, chooseWho, city, setCity, prefs, patchPrefs, resyncNow, resetCoupleCode } = useApp();
  const { compact } = useLayout();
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
          <Text style={styles.title}>Vocês dois</Text>
          <Text style={styles.sub}>
            Este celular é o do {personName(who)}. Manda o código para {other.name} entrar no mesmo cantinho.
          </Text>
        </View>
      </FadeIn>

      <View style={styles.who}>
        <Avatar personId={who} size={36} />
        <Text style={styles.whoText} numberOfLines={2}>
          {personName(who)} neste aparelho
        </Text>
      </View>

      <GroupLabel>Código do casal</GroupLabel>
      <View style={styles.codeBox}>
        <Text
          style={[styles.code, compact && styles.codeCompact]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          selectable
        >
          {coupleCode}
        </Text>
        <Text style={styles.codeHint}>{synced ? 'Sincronizado agora' : 'Sem internet agora'} · não expira</Text>
      </View>
      <View style={styles.actionStack}>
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
      </View>

      <GroupLabel>Lugar e clima</GroupLabel>
      <SettingBlock
        icon="partly-sunny-outline"
        title="Cidade do clima"
        text={
          prefs.lat != null
            ? `${city}${prefs.uf ? ` · ${prefs.uf}` : ''} · localização precisa`
            : 'CEP, GPS ou uma cidade da lista.'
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
            <Text style={styles.locatingText}>olhando o mapa…</Text>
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

      <GroupLabel>Padrões dos planos</GroupLabel>
      <SettingBlock icon="sunny-outline" title="O que conta como fim de semana" text="Sexta entra se vocês já começam o rolê nela.">
        <NativePicker
          selectedValue={prefs.weekendStart || 'saturday'}
          onValueChange={(value) => patchPrefs({ weekendStart: value })}
          options={WEEKEND_OPTIONS.map((item) => ({ value: item.id, label: item.label }))}
        />
      </SettingBlock>

      <SettingBlock icon="refresh-outline" title="Ao criar um plano" text="Repetição e pra quem. Cada plano ainda pode mudar.">
        <NativePicker
          label="Repetição padrão"
          selectedValue={prefs.defaultRepeat || 'once'}
          onValueChange={(value) => patchPrefs({ defaultRepeat: value })}
          options={REPEAT_OPTIONS.map((item) => ({ value: item.id, label: item.label }))}
        />
        <Text style={styles.hourLabel}>Pra quem</Text>
        <ChipRow style={styles.chips}>
          <Chip label="Nós dois" active={prefs.defaultForWho === 'ambos'} onPress={() => patchPrefs({ defaultForWho: 'ambos' })} color={colors.gold} />
          <Chip label="Elias" active={prefs.defaultForWho === 'elias'} onPress={() => patchPrefs({ defaultForWho: 'elias' })} color={colors.lilac} />
          <Chip label="Érica" active={prefs.defaultForWho === 'erica'} onPress={() => patchPrefs({ defaultForWho: 'erica' })} color={colors.rose} />
        </ChipRow>
      </SettingBlock>

      <SettingBlock icon="notifications-outline" title="Lembrete padrão" text={`Aviso às ${prefs.notifyHour}. Vale para planos novos.`}>
        <View style={styles.switchBlock}>
          <NativeSwitchRow
            label="2 dias antes"
            value={!!prefs.notifyTwoDaysBefore}
            onValueChange={(v) => patchPrefs({ notifyTwoDaysBefore: v })}
          />
          <NativeSwitchRow
            label="1 dia antes"
            value={!!prefs.notifyDayBefore}
            onValueChange={(v) => patchPrefs({ notifyDayBefore: v })}
          />
          <NativeSwitchRow
            label="No dia"
            value={!!prefs.notifyOnDay}
            onValueChange={(v) => patchPrefs({ notifyOnDay: v })}
          />
          <NativeSwitchRow
            label="No horário do plano"
            value={!!prefs.notifyAtTime}
            onValueChange={(v) => patchPrefs({ notifyAtTime: v })}
            hint="Usa a hora marcada no evento"
          />
        </View>
        <NativePicker
          label="Horário do aviso"
          selectedValue={prefs.notifyHour || '10:00'}
          onValueChange={(value) => patchPrefs({ notifyHour: value })}
          options={['08:00', '10:00', '12:00', '18:00', '20:00'].map((hour) => ({
            value: hour,
            label: hour,
          }))}
        />
      </SettingBlock>

      <GroupLabel>Ajuda e conta</GroupLabel>
      <SettingBlock
        icon="heart-outline"
        title="Como funciona"
        text="O código não expira. O que um coloca, o outro vê em alguns segundos. Lembrete fica neste celular."
      />
      <View style={styles.actionStack}>
        <Button
          label="Abrir o guia do app"
          icon="information-circle-outline"
          variant="outline"
          onPress={() => openInfo()}
        />
        <Button
          label={`Passar este celular para ${other.name}`}
          variant="outline"
          onPress={() => {
            chooseWho(who === 'elias' ? 'erica' : 'elias').catch(() => {});
          }}
        />
        <Button label="Sair do espaço" variant="ghost" onPress={leave} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { paddingTop: space.sm, paddingBottom: space.sm },
  title: { ...type.title, marginTop: space.md },
  sub: { ...type.bodyMuted, marginTop: space.sm },
  who: {
    marginTop: space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  whoText: { ...type.label, flex: 1, minWidth: 0 },
  groupLabel: {
    ...type.caption,
    color: colors.muted,
    marginTop: space.xxl,
    marginBottom: space.sm,
    textTransform: 'none',
    letterSpacing: 0,
  },
  codeBox: {
    backgroundColor: colors.teal,
    borderRadius: radius.xl,
    paddingVertical: space.xl,
    paddingHorizontal: space.lg,
    alignItems: 'center',
  },
  code: { ...type.display, color: colors.white, letterSpacing: 3, textAlign: 'center' },
  codeCompact: { fontSize: 30, lineHeight: 36, letterSpacing: 2 },
  codeHint: { ...type.meta, marginTop: space.sm, color: colors.okSoft, textAlign: 'center' },
  actionStack: { marginTop: space.md, gap: 0 },
  chips: { marginTop: space.md },
  switchBlock: {
    marginTop: space.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  hourLabel: { ...type.caption, marginTop: space.lg, marginBottom: space.xs },
  cepActions: { marginTop: space.sm },
  locatingRow: { marginTop: space.md, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  locatingText: { ...type.meta, flex: 1, flexShrink: 1 },
  input: {
    marginTop: space.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.soft,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: type.body.fontFamily,
    color: colors.ink,
    fontSize: 16,
  },
});
