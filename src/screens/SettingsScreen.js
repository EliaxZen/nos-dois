import React, { useEffect, useState } from 'react';
import { Share, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useApp } from '../context/AppContext';
import { NEWS, newsMessage } from '../lib/changelog';
import { CITIES } from '../lib/extras';
import { codeFingerprint, formatCoupleCode, isStrongCode } from '../lib/ids';
import { explainCoupleCode, inviteMessage } from '../lib/pairCode';
import { syncLine } from '../lib/presence';
import { openInfo } from '../lib/navigate';
import { enableGeoReminders } from '../lib/geofence';
import { lookupCep, requestPreciseLocation } from '../lib/location';
import { requestNotificationPermission } from '../lib/notifications';
import { notificationStatusLine } from '../lib/notifyStatus';
import { checkForApkUpdate } from '../lib/apkUpdate';
import { checkForOtaUpdate } from '../lib/otaUpdate';
import { clearAvatar, photosAvailable, setAvatar } from '../lib/photos';
import { REPEAT_OPTIONS, WEEKEND_OPTIONS } from '../lib/options';
import { colors, hardShadow, otherPerson, palettes, personName, radius, space, themedStyles, type } from '../theme';
import { Screen, useLayout } from '../ui/layout';
import { FadeIn, HeartLoader, PressableScale } from '../ui/motion';
import NativePicker from '../ui/NativePicker';
import NativeSwitchRow from '../ui/NativeSwitchRow';
import ThemedTextInput from '../ui/ThemedTextInput';
import { ActionRow, Avatar, Chip, ChipRow, CoupleAvatars, Group, SettingBlock } from '../ui/primitives';
import { softAlert, softConfirm, softDialog } from '../ui/softDialogBus';
import { THEME_MODES, useScheme, useThemeMode } from '../theme/scheme';

function formatCep(value) {
  const digits = String(value || '')
    .replace(/\D/g, '')
    .slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}

function GroupLabel({ children }) {
  return <Text style={styles.groupLabel}>{children}</Text>;
}

export default function SettingsScreen() {
  const [themeMode, setThemeMode] = useThemeMode();
  useScheme(); // re-pinta a tela quando o tema claro/escuro troca
  const {
    who,
    coupleCode,
    syncStatus,
    presenceLabel,
    leaveCouple,
    chooseWho,
    city,
    setCity,
    prefs,
    patchPrefs,
    resyncNow,
    resetCoupleCode,
    switchCouple,
    testRemindersNow,
    nudgePartner,
    bag,
    updateBag,
  } = useApp();
  const { compact } = useLayout();
  const other = otherPerson(who);
  const [copied, setCopied] = useState(false);
  const [cep, setCep] = useState(prefs.cep || '');
  const [locating, setLocating] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [nudging, setNudging] = useState(false);
  const [newInvite, setNewInvite] = useState('');
  const [testingNotif, setTestingNotif] = useState(false);
  const [checkingOta, setCheckingOta] = useState(false);
  const [notifyLine, setNotifyLine] = useState('');
  const [notifyOk, setNotifyOk] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const canAvatar = !!coupleCode && photosAvailable();
  const hasAvatar = !!(bag && bag.avatars && bag.avatars[who] && bag.avatars[who].photoId);

  const editAvatar = async () => {
    if (avatarBusy) return;
    const buttons = [{ id: 'pick', label: 'Escolher foto', role: 'primary' }];
    if (hasAvatar) buttons.push({ id: 'remove', label: 'Remover foto', role: 'destructive' });
    buttons.push({ id: 'cancel', label: 'Deixa pra lá', role: 'cancel' });
    const choice = await softDialog({
      title: 'Sua foto',
      message: `Aparece pra ${other.name} e aqui no app, no lugar da inicial. Só você troca a sua.`,
      buttons,
    });
    if (choice !== 'pick' && choice !== 'remove') return;
    setAvatarBusy(true);
    try {
      if (choice === 'pick') await setAvatar(coupleCode, who, updateBag);
      else await clearAvatar(coupleCode, who, updateBag);
    } catch (_error) {
      await softAlert('Não deu', 'A foto não foi. Confere a internet e tenta de novo.');
    } finally {
      setAvatarBusy(false);
    }
  };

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
      await Clipboard.setStringAsync(inviteMessage(coupleCode));
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch (_error) {
      await softAlert('Não copiou', 'Anota o código que está na tela — o amor às vezes falha no Ctrl+C.');
    }
  };

  const shareCode = async () => {
    try {
      await Share.share({
        message: inviteMessage(coupleCode),
      });
    } catch (_error) {
      await softAlert('Não compartilhou', 'Copia o código e manda no WhatsApp.');
    }
  };

  const leave = async () => {
    const choice = await softConfirm(
      'Sair deste cantinho?',
      'A agenda continua no outro celular. É só entrar de novo com o mesmo código.',
      {
        confirmLabel: 'Sair do espaço',
        cancelLabel: 'Ficar',
        destructive: true,
      }
    );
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
      title: isStrongCode(coupleCode) ? 'Trocar a chave do cantinho?' : 'Trocar por um código forte?',
      message: `Tudo vai pra um cantinho novo com chave nova, e o código atual para de funcionar. ${other.name} vai ver um aviso e só precisa tocar no link novo — nada se perde.`,
      buttons: [
        { id: 'cancel', label: 'Deixa como está', role: 'cancel' },
        { id: 'confirm', label: 'Trocar agora', role: 'primary' },
      ],
    });
    if (choice !== 'confirm' || resetting) return;
    setResetting(true);
    try {
      const next = await resetCoupleCode();
      await softAlert(
        'Chave novinha',
        next.retired
          ? `Agora manda o convite novo pra ${other.name} (botão "Mandar convite").`
          : `Trocou aqui, mas o código antigo ainda não foi desligado (sem internet?). Manda o convite novo pra ${other.name} mesmo assim.`
      );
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

      <PressableScale
        style={styles.who}
        onPress={canAvatar ? editAvatar : undefined}
        disabled={!canAvatar || avatarBusy}
        accessibilityRole={canAvatar ? 'button' : 'text'}
        accessibilityLabel={
          canAvatar
            ? `${personName(who)} neste aparelho. Mudar minha foto de perfil`
            : `${personName(who)} neste aparelho`
        }
        accessibilityHint={canAvatar ? 'Abre as opções para escolher ou remover a foto' : undefined}
      >
        <Avatar personId={who} size={36} />
        <Text style={styles.whoText} numberOfLines={2}>
          {avatarBusy ? 'Atualizando a foto…' : `${personName(who)} neste aparelho`}
        </Text>
        {canAvatar ? <Ionicons name="camera-outline" size={18} color={colors.ink} accessibilityElementsHidden /> : null}
      </PressableScale>

      <GroupLabel>Código do casal</GroupLabel>
      <View style={styles.codeBox}>
        <Text
          style={[styles.code, compact && styles.codeCompact]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          selectable
        >
          {formatCoupleCode(coupleCode)}
        </Text>
        <Text style={styles.codeHint}>
          {syncStatus === 'moved' ? 'Código aposentado' : syncLine(syncStatus)}
          {' · '}final {codeFingerprint(coupleCode)}
        </Text>
        {presenceLabel ? <Text style={styles.presenceHint}>{presenceLabel}</Text> : null}
      </View>
      {syncStatus === 'moved' ? (
        <SettingBlock
          icon="key-outline"
          title={`${other.name} trocou a chave`}
          text="Este código foi desligado. Toca no link novo que chegou, ou cola ele aqui — o que só está neste celular vai junto."
        >
          <ThemedTextInput
            value={newInvite}
            onChangeText={setNewInvite}
            placeholder="cola o convite novo"
            autoCapitalize="none"
            autoCorrect={false}
            variant="field"
            style={styles.inputGap}
            accessibilityLabel="Convite novo"
          />
          <Chip
            full
            label="Entrar no cantinho novo"
            color={colors.teal}
            onPress={async () => {
              const check = explainCoupleCode(newInvite);
              if (!check.ok || check.code === coupleCode) {
                await softAlert('Convite estranho', check.message || 'Esse ainda é o código antigo.');
                return;
              }
              try {
                await switchCouple(check.code);
                setNewInvite('');
              } catch (_error) {
                await softAlert('Não entrou', 'Confere a internet e tenta de novo.');
              }
            }}
          />
        </SettingBlock>
      ) : null}
      <Group style={styles.groupGap}>
        <ActionRow
          icon={copied ? 'checkmark' : 'copy-outline'}
          label={copied ? 'Convite copiado' : 'Copiar convite'}
          chevron={false}
          onPress={copy}
        />
        <ActionRow icon="share-outline" label="Mandar convite" onPress={shareCode} />
        <ActionRow
          icon="sync-outline"
          label={syncing ? 'juntando as agendas…' : 'Sincronizar agora'}
          loading={syncing}
          chevron={false}
          onPress={resync}
        />
        <ActionRow
          icon="heart-outline"
          label={nudging ? 'mandando o toque…' : `Dar um toque ${other.id === 'elias' ? 'no' : 'na'} ${other.name}`}
          loading={nudging}
          chevron={false}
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
      </Group>

      <GroupLabel>Aparência neste celular</GroupLabel>
      <SettingBlock
        icon="contrast-outline"
        title="Claro ou escuro"
        text={`${(THEME_MODES.find((m) => m.id === themeMode) || THEME_MODES[0]).hint}. Cada celular escolhe o seu; o tema da estação fica no Cantinho+.`}
      >
        <ChipRow style={styles.chips} columns={3}>
          {THEME_MODES.map((m) => (
            <Chip
              key={m.id}
              label={m.label}
              active={themeMode === m.id}
              onPress={() => setThemeMode(m.id)}
              color={colors.teal}
            />
          ))}
        </ChipRow>
      </SettingBlock>

      <GroupLabel>Avisos neste celular</GroupLabel>
      <Group>
        <ActionRow
          icon="notifications-outline"
          label={testingNotif ? 'tocando avisos…' : 'Tocar lembretes neste celular'}
          loading={testingNotif}
          chevron={false}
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
          <ActionRow
            icon="notifications-circle-outline"
            label="Liberar avisos neste celular"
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
      </Group>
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
          variant="field"
          style={styles.inputGap}
          accessibilityLabel="CEP"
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
                  await softAlert(
                    'Sem localização',
                    'Libera o GPS nas permissões do celular — a gente puxa a cidade certinha.'
                  );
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
      <SettingBlock
        icon="sunny-outline"
        title="O que conta como fim de semana"
        text="Sexta entra se vocês já começam o rolê nela."
      >
        <NativePicker
          selectedValue={prefs.weekendStart || 'saturday'}
          onValueChange={(value) => patchPrefs({ weekendStart: value })}
          options={WEEKEND_OPTIONS.map((item) => ({ value: item.id, label: item.label }))}
        />
      </SettingBlock>

      <SettingBlock
        icon="refresh-outline"
        title="Ao criar um plano"
        text="Repetição e pra quem. Cada plano ainda pode mudar."
      >
        <NativePicker
          label="Repetição padrão"
          selectedValue={prefs.defaultRepeat || 'once'}
          onValueChange={(value) => patchPrefs({ defaultRepeat: value })}
          options={REPEAT_OPTIONS.map((item) => ({ value: item.id, label: item.label }))}
        />
        <Text style={styles.hourLabel}>Pra quem</Text>
        <ChipRow style={styles.chips}>
          <Chip
            label="Nós dois"
            active={prefs.defaultForWho === 'ambos'}
            onPress={() => patchPrefs({ defaultForWho: 'ambos' })}
            color={colors.gold}
          />
          <Chip
            label="Elias"
            active={prefs.defaultForWho === 'elias'}
            onPress={() => patchPrefs({ defaultForWho: 'elias' })}
            color={colors.lilac}
          />
          <Chip
            label="Érica"
            active={prefs.defaultForWho === 'erica'}
            onPress={() => patchPrefs({ defaultForWho: 'erica' })}
            color={colors.rose}
          />
        </ChipRow>
      </SettingBlock>

      <SettingBlock icon="phone-portrait-outline" title="Toque" text="Vibração curta ao escolher e confirmar.">
        <View style={styles.switchBlock}>
          <NativeSwitchRow
            label="Vibrar ao tocar"
            value={prefs.haptics !== false}
            onValueChange={(v) => patchPrefs({ haptics: v })}
          />
        </View>
      </SettingBlock>

      <SettingBlock
        icon="notifications-outline"
        title="Lembrete padrão"
        text={`Aviso às ${prefs.notifyHour}. Vale para planos novos.`}
      >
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

      <SettingBlock
        icon="location-outline"
        title="Aviso ao chegar no lugar"
        text="Desligado por padrão. Se ligar, este celular avisa “Chegou perto de…” quando você chegar a uns 300 m do lugar de um plano, só no dia dele. Precisa de localização “o tempo todo”. A sua posição fica só neste celular e nunca vai pra agenda; só o lugar do plano sincroniza. Vale para os próximos planos com lugar marcado."
      >
        <View style={styles.switchBlock}>
          <NativeSwitchRow
            label="Avisar ao chegar perto do lugar"
            value={!!prefs.geoReminders}
            onValueChange={async (v) => {
              if (!v) {
                patchPrefs({ geoReminders: false });
                return;
              }
              const res = await enableGeoReminders();
              if (res.ok) {
                patchPrefs({ geoReminders: true });
                return;
              }
              await softAlert(
                'Não liguei o aviso por lugar',
                res.reason === 'unsupported'
                  ? 'Esta versão do app não tem esse recurso. Instale a versão nova.'
                  : 'Pra avisar com o app fechado, libere a localização “o tempo todo” nas configurações do celular e tente de novo.'
              );
            }}
          />
        </View>
      </SettingBlock>

      <GroupLabel>Ajuda e conta</GroupLabel>
      <SettingBlock
        icon="heart-outline"
        title="Como funciona"
        text="O código não expira. O que um coloca, o outro vê em alguns segundos. Lembrete fica neste celular."
      />
      <Group style={styles.groupGap}>
        <ActionRow
          icon="sparkles-outline"
          label="Novidades desta versão"
          onPress={() => softDialog({ title: NEWS.title, message: newsMessage() })}
        />
        <ActionRow icon="information-circle-outline" label="Abrir o guia do app" onPress={() => openInfo()} />
        <ActionRow
          icon="cloud-download-outline"
          label={checkingOta ? 'procurando carinho novo…' : 'Buscar atualização'}
          loading={checkingOta}
          chevron={false}
          onPress={async () => {
            if (checkingOta) return;
            setCheckingOta(true);
            try {
              // DI-04: sem OTA, vê se há APK novo (OTA não chega em versão com runtime diferente)
              const ota = await checkForOtaUpdate({ force: true });
              if (!ota && (await checkForApkUpdate({ manual: true })) === 'uptodate') {
                await softAlert('Tudo em dia', 'Este celular já está na versão mais nova do Nós Dois.');
              }
            } catch (_error) {
              await softAlert('Não achou atualização', 'Confere a internet e tenta de novo daqui a pouco.');
            } finally {
              setCheckingOta(false);
            }
          }}
        />
        <ActionRow
          icon="refresh-outline"
          label={
            resetting ? 'trocando a chave…' : isStrongCode(coupleCode) ? 'Trocar a chave' : 'Trocar por código forte'
          }
          loading={resetting}
          chevron={false}
          onPress={resetCode}
        />
        <ActionRow
          icon="swap-horizontal-outline"
          label={`Passar este celular para ${other.name}`}
          chevron={false}
          onPress={() => {
            chooseWho(who === 'elias' ? 'erica' : 'elias').catch(() => {});
          }}
        />
        <ActionRow icon="exit-outline" label="Sair do espaço" tone="danger" onPress={leave} />
      </Group>
    </Screen>
  );
}

const styles = themedStyles(() => ({
  head: { paddingTop: space.sm, paddingBottom: space.sm },
  title: { ...type.title, marginTop: space.md },
  sub: { ...type.bodyMuted, marginTop: space.sm },
  who: {
    marginTop: space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    alignSelf: 'flex-start',
    backgroundColor: colors.card,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.line,
    paddingVertical: space.xs,
    paddingLeft: space.xs,
    paddingRight: space.lg,
  },
  whoText: { ...type.label, flexShrink: 1, minWidth: 0 },
  groupLabel: {
    ...type.label,
    color: colors.muted,
    marginTop: space.xxl,
    marginBottom: space.sm,
    marginLeft: space.xs,
  },
  groupGap: { marginTop: space.md },
  // bloco do código: sempre escuro (como um cartão), sombra coral
  codeBox: {
    backgroundColor: colors.codeBg,
    borderWidth: 2,
    borderColor: colors.line,
    borderRadius: radius.xl,
    boxShadow: hardShadow(6, colors.rose),
    marginRight: 6,
    paddingVertical: space.xl,
    paddingHorizontal: space.lg,
    alignItems: 'center',
  },
  code: { ...type.code, color: colors.gold, textAlign: 'center' },
  codeCompact: { fontSize: 30, lineHeight: 36, letterSpacing: 2 },
  codeHint: { ...type.meta, marginTop: space.sm, color: palettes.light.okSoft, textAlign: 'center' },
  presenceHint: {
    ...type.meta,
    marginTop: space.xs,
    color: palettes.light.peach,
    fontWeight: '600',
    textAlign: 'center',
  },
  notifyStatus: { ...type.meta, marginTop: space.sm, marginLeft: space.xs, color: colors.teal, fontWeight: '600' },
  notifyStatusWarn: { color: colors.warnInk },
  chips: { marginTop: space.md },
  switchBlock: {
    marginTop: space.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  hourLabel: { ...type.label, marginTop: space.lg, marginBottom: space.xs },
  cepActions: { marginTop: space.sm },
  locatingRow: { marginTop: space.md, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  locatingText: { ...type.meta, flex: 1, flexShrink: 1 },
  inputGap: { marginTop: space.md },
}));
