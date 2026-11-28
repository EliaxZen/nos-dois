import React, { useEffect, useState } from 'react';
import { Share, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useApp } from '../context/AppContext';
import { CITIES } from '../lib/extras';
import { openInfo } from '../lib/navigate';
import { lookupCep, requestPreciseLocation } from '../lib/location';
import { requestNotificationPermission } from '../lib/notifications';
import { notificationStatusLine } from '../lib/notifyStatus';
import { checkForOtaUpdate } from '../lib/otaUpdate';
import { REPEAT_OPTIONS, WEEKEND_OPTIONS } from '../lib/options';
import { colors, otherPerson, personName, radius, space, type } from '../theme';
import { Screen, useLayout } from '../ui/layout';
import { FadeIn, HeartLoader } from '../ui/motion';
import NativePicker from '../ui/NativePicker';
import NativeSwitchRow from '../ui/NativeSwitchRow';
import ThemedTextInput from '../ui/ThemedTextInput';
import { Avatar, Button, Chip, ChipRow, CoupleAvatars, SettingBlock } from '../ui/primitives';
import { softAlert, softConfirm, softDialog } from '../ui/softDialogBus';

function formatCep(value) {
  const digits = String(value || '').replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}

function GroupLabel({ children }) {
  return <Text style={styles.groupLabel}>{children}</Text>;
}

export default function SettingsScreen() {
  const {
    who,
    coupleCode,
    synced,
    presenceLabel,
    leaveCouple,
    chooseWho,
    city,
    setCity,
    prefs,
    patchPrefs,
    resyncNow,
    resetCoupleCode,
    testRemindersNow,
    nudgePartner,
  } = useApp();
  const { compact } = useLayout();
  const other = otherPerson(who);
  const [copied, setCopied] = useState(false);
  const [cep, setCep] = useState(prefs.cep || '');
  const [locating, setLocating] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [nudging, setNudging] = useState(false);
  const [testingNotif, setTestingNotif] = useState(false);
  const [checkingOta, setCheckingOta] = useState(false);
  const [notifyLine, setNotifyLine] = useState('');
  const [notifyOk, setNotifyOk] = useState(false);

  useEffect(() => {
    let alive = true;
    notificationStatusLine()
      .then((status) => {
        if (!alive || !status) return;
        setNotifyLine(status.line || '');
        setNotifyOk(!!status.ok);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const copy = async () => {
    try {
      await Clipboard.setStringAsync(coupleCode || '');
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch (_error) {
      await softAlert('Não copiou', 'Anota o código que está na tela — o amor às vezes falha no Ctrl+C.');
    }
  };

  const shareCode = async () => {
    try {
      await Share.share({
        message: `Entra no Nós Dois com o código ${coupleCode} — é o cantinho da gente.`,
      });
    } catch (_error) {
      await softAlert('Não compartilhou', 'Copia o código e manda no WhatsApp.');
    }
  };

  const leave = async () => {
    const choice = await softConfirm('Sair deste cantinho?', 'A agenda continua no outro celular. É só entrar de novo com o mesmo código.', {
      confirmLabel: 'Sair do espaço',
      cancelLabel: 'Ficar',
      destructive: true,
    });
    if (choice !== 'confirm') return;
    try {
      await leaveCouple();
    } catch (_error) {
      await softAlert('Não saiu', 'Fecha e abre o app se isso continuar.');
    }
  };

  const resync = async () => {
    if (syncing) return;
    setSyncing(true);
    try {
      await resyncNow();
      await softAlert('Tudo alinhadinho', 'Os dois celulares devem ver os mesmos planos em alguns segundos.');
    } catch (_error) {
      await softAlert('Não sincronizou', 'Confere a internet e tenta de novo — o cantinho espera.');
    } finally {
      setSyncing(false);
    }
  };

  const resetCode = async () => {
    const choice = await softDialog({
      title: 'Gerar um código novo?',
      message:
        'O código atual não expira. O novo leva os planos deste celular. No outro: sair do espaço e entrar com o código novo.',
      buttons: [
        { id: 'cancel', label: 'Deixa como está', role: 'cancel' },
        { id: 'confirm', label: 'Gerar novo', role: 'primary' },
      ],
    });
    if (choice !== 'confirm' || resetting) return;
    setResetting(true);
    try {
      const next = await resetCoupleCode();
      await softAlert('Código novinho', `Manda ${next} pro outro celular entrar de novo no cantinho.`);
    } catch (_error) {
      await softAlert('Não resetou', 'Tenta de novo com internet.');
    } finally {
      setResetting(false);
    }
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
        {presenceLabel ? <Text style={styles.presenceHint}>{presenceLabel}</Text> : null}
      </View>
      <View style={styles.actionStack}>
        <Button label={copied ? 'Código copiado' : 'Copiar código'} icon={copied ? 'checkmark' : 'copy-outline'} variant="outline" onPress={copy} />
        <Button label="Mandar código" icon="share-outline" variant="outline" onPress={shareCode} />
        <Button
          label={syncing ? 'juntando as agendas…' : 'Sincronizar agora'}
          icon="sync-outline"
          variant="outline"
          loading={syncing}
          onPress={resync}
        />
        <Button
          label={nudging ? 'mandando o toque…' : `Dar um toque ${other.id === 'elias' ? 'no' : 'na'} ${other.name}`}
          icon="heart-outline"
          variant="outline"
          loading={nudging}
          onPress={async () => {
            if (nudging) return;
            setNudging(true);
            try {
              const result = await nudgePartner();
              await softAlert(
                'Toque a caminho',
                result && result.pushed
                  ? `Mandei um aviso direto pro celular d${other.id === 'elias' ? 'o' : 'a'} ${other.name}.`
                  : `Quando ${other.name} sincronizar (abrir o app ou já estiver com ele aberto), o celular avisa.`
              );
            } catch (_error) {
              await softAlert('Não mandou o toque', 'Confere a internet e tenta de novo.');
            } finally {
              setNudging(false);
            }
          }}
        />
        <Button
          label={testingNotif ? 'tocando avisos…' : 'Tocar lembretes neste celular'}
          icon="notifications-outline"
          variant="outline"
          loading={testingNotif}
          onPress={async () => {
            if (testingNotif) return;
            setTestingNotif(true);
            try {
              const n = await testRemindersNow();
              const status = await notificationStatusLine();
              setNotifyLine(status.line || '');
              setNotifyOk(!!status.ok);
              await softAlert(
                n ? 'Avisos neste aparelho' : 'Sem permissão de aviso',
                n
                  ? `Toquei ${n} aviso(s) aqui. Isso não chega no outro celular — pra ${other.name}, use o toque.`
                  : 'Libera notificações do Nós Dois nas configurações do celular.'
              );
            } catch (_error) {
              await softAlert('Não tocou', 'Tenta de novo em alguns segundos.');
            } finally {
              setTestingNotif(false);
            }
          }}
        />
        {!notifyOk ? (
          <Button
            label="Liberar avisos neste celular"
            icon="notifications-circle-outline"
            variant="outline"
            onPress={async () => {
              let ok = false;
              try {
                ok = await requestNotificationPermission();
                const status = await notificationStatusLine();
                setNotifyLine((status && status.line) || '');
                setNotifyOk(!!(status && status.ok));
              } catch (_error) {
                // segue com o aviso de bloqueado
              }
              await softAlert(
                ok ? 'Avisos liberados' : 'Ainda bloqueado',
                ok
                  ? 'Este celular pode receber lembretes e toques.'
                  : 'Abre as configurações do celular → Apps → Nós Dois → Notificações e libera.'
              );
            }}
          />
        ) : null}
        <Button
          label={checkingOta ? 'procurando carinho novo…' : 'Buscar atualização'}
          icon="cloud-download-outline"
          variant="outline"
          loading={checkingOta}
          onPress={async () => {
            if (checkingOta) return;
            setCheckingOta(true);
            try {
              await checkForOtaUpdate({ force: true });
            } catch (_error) {
              await softAlert('Não achou atualização', 'Confere a internet e tenta de novo daqui a pouco.');
            } finally {
              setCheckingOta(false);
            }
          }}
        />
        <Button
          label={resetting ? 'trocando o código…' : 'Gerar novo código'}
          icon="refresh-outline"
          variant="outline"
          loading={resetting}
          onPress={resetCode}
        />
      </View>
      {notifyLine ? (
        <Text style={[styles.notifyStatus, !notifyOk && styles.notifyStatusWarn]}>{notifyLine}</Text>
      ) : null}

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
        <ThemedTextInput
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
                await softAlert('CEP não achou', (error && error.message) || 'Confere os 8 números.');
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
                  await softAlert('Sem localização', 'Libera o GPS nas permissões do celular — a gente puxa a cidade certinha.');
                  return;
                }
                setCity(place.name);
                patchPrefs({
                  lat: place.lat,
                  lon: place.lon,
                  uf: place.uf,
                  placeSource: 'gps',
                });
              } catch (_error) {
                await softAlert('Sem localização', 'Tenta de novo ou usa o CEP — o cantinho continua.');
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
                } catch (_error) {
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
  codeHint: { ...type.meta, marginTop: space.sm, color: 'rgba(255,255,255,0.82)', textAlign: 'center' },
  presenceHint: { ...type.meta, marginTop: 4, color: colors.peach, fontWeight: '600', textAlign: 'center' },
  notifyStatus: { ...type.meta, marginTop: space.sm, color: colors.teal, textAlign: 'center', fontWeight: '600' },
  notifyStatusWarn: { color: colors.warnInk },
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
