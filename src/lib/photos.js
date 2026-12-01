import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { b64ToBytes } from './cryptoSync';
import { coupleDocId, uid } from './ids';
import { getPhotoChunk, putPhotoChunk } from './sync';
import { newPhotoRef, splitChunks } from './coupleBag';
import { asArray, parseJson } from './safe';

const MAX_BYTES = 150 * 1024;
// 1080px/0.6 primeiro; se passar de 150KB, desce até caber (menos pedaços = menos docs na nuvem)
const LADDER = [
  [1080, 0.6],
  [900, 0.5],
  [720, 0.45],
  [600, 0.4],
];
const DIR = 'nosdois-photos';

/** Módulos nativos opcionais: APK antigo / Expo Go / web não têm, e o recurso some em vez de quebrar. */
function load() {
  if (Platform.OS === 'web') return null;
  try {
    return {
      picker: require('expo-image-picker'),
      manip: require('expo-image-manipulator'),
      fs: require('expo-file-system'),
    };
  } catch (_error) {
    return null;
  }
}

let mods;
export function photosAvailable() {
  if (mods === undefined) mods = load();
  return !!mods;
}

function fileFor(id) {
  const { File, Directory, Paths } = mods.fs;
  const dir = new Directory(Paths.document, DIR);
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  return new File(dir, `${id}.jpg`);
}

function saveLocal(id, bytes) {
  const file = fileFor(id);
  if (!file.exists) file.create({ overwrite: true });
  file.writeSync(bytes);
  return file.uri;
}

/** Foto já no aparelho (cache) ou null. */
export function localPhotoUri(id) {
  if (!photosAvailable()) return null;
  try {
    const file = fileFor(id);
    return file.exists ? file.uri : null;
  } catch (_error) {
    return null;
  }
}

async function compress(asset, ladder = LADDER, max = MAX_BYTES) {
  const { ImageManipulator, SaveFormat } = mods.manip;
  const big = Math.max(asset.width || 0, asset.height || 0);
  let bytes;
  for (const [side, quality] of ladder) {
    const ctx = ImageManipulator.manipulate(asset.uri);
    if (big > side) ctx.resize((asset.width || 0) >= (asset.height || 0) ? { width: side } : { height: side });
    const ref = await ctx.renderAsync();
    const out = await ref.saveAsync({ compress: quality, format: SaveFormat.JPEG, base64: true });
    bytes = b64ToBytes(out.base64);
    if (bytes.length <= max) break;
  }
  return bytes;
}

const queueKey = (code) => `nosdois:photoq:${coupleDocId(code)}`;

async function readQueue(code) {
  return asArray(parseJson(await AsyncStorage.getItem(queueKey(code)), [])).filter((r) => r && r.id);
}

/** Fotos escolhidas que ainda não subiram (sem rede etc.): ficam no aparelho e são reenviadas. */
export const pendingPhotos = readQueue;

async function dropQueued(code, id) {
  const rest = (await readQueue(code)).filter((r) => r.id !== id);
  await AsyncStorage.setItem(queueKey(code), JSON.stringify(rest));
}

async function upload(code, ref, bytes) {
  const parts = splitChunks(bytes);
  for (let i = 0; i < parts.length; i += 1) await putPhotoChunk(code, ref.id, i, parts[i]);
}

let flushing = null;
/** Sobe a fila; só depois de subir tudo a referência entra no bag (o outro celular nunca vê foto "sem corpo"). */
export function flushPending(code, updateBag) {
  if (!photosAvailable() || !coupleDocId(code)) return Promise.resolve(0);
  if (!flushing) {
    flushing = (async () => {
      let sent = 0;
      for (const ref of await readQueue(code)) {
        const file = fileFor(ref.id);
        if (!file.exists) {
          await dropQueued(code, ref.id);
          continue;
        }
        try {
          await upload(code, ref, await file.bytes());
        } catch (_error) {
          continue; // sem rede / 429: fica na fila e tenta no próximo ciclo
        }
        await updateBag((bag) => ({ ...bag, photos: [...asArray(bag.photos), ref] }));
        await dropQueued(code, ref.id);
        sent += 1;
      }
      return sent;
    })().finally(() => {
      flushing = null;
    });
  }
  return flushing;
}

/** Escolhe, reduz, guarda local e tenta subir. null = cancelou; { pending: true } = ficou na fila. */
export async function addPhoto(code, eventId, by, updateBag) {
  if (!photosAvailable()) return null;
  const res = await mods.picker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
  if (res.canceled || !res.assets || !res.assets[0]) return null;
  const bytes = await compress(res.assets[0]);
  const ref = newPhotoRef({ id: uid(), eventId, by, n: splitChunks(bytes).length });
  saveLocal(ref.id, bytes);
  await AsyncStorage.setItem(queueKey(code), JSON.stringify([...(await readQueue(code)), ref]));
  await flushPending(code, updateBag);
  const pending = (await readQueue(code)).some((r) => r.id === ref.id);
  return { id: ref.id, pending };
}

/** Lápide no bag (os dois param de mostrar) + apaga o arquivo local. Os docs cifrados na nuvem ficam órfãos. */
export async function removePhoto(code, id, updateBag) {
  await dropQueued(code, id);
  await updateBag((bag) => ({
    ...bag,
    photos: asArray(bag.photos).map((p) => (p.id === id ? { ...p, deleted: true, updatedAt: Date.now() } : p)),
  }));
  try {
    const file = fileFor(id);
    if (file.exists) file.delete();
  } catch (_error) {
    // arquivo preso: só ocupa espaço
  }
}

const inflight = new Map();
/** Cache primeiro; senão baixa os pedaços, decifra e grava. null = ainda não deu (tenta de novo depois). */
export function fetchPhoto(code, ref) {
  const cached = localPhotoUri(ref.id);
  if (cached) return Promise.resolve(cached);
  if (!photosAvailable()) return Promise.resolve(null);
  if (!inflight.has(ref.id)) {
    inflight.set(
      ref.id,
      (async () => {
        try {
          const parts = [];
          for (let i = 0; i < (ref.n || 1); i += 1) {
            const part = await getPhotoChunk(code, ref.key || ref.id, i);
            if (!part) return null;
            parts.push(part);
          }
          const all = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
          let at = 0;
          parts.forEach((p) => {
            all.set(p, at);
            at += p.length;
          });
          if (ref.key && all.length < 100) return null; // foto de perfil apagada (sobrescrita com 1 byte)
          return saveLocal(ref.id, all);
        } catch (_error) {
          return null;
        }
      })().finally(() => inflight.delete(ref.id))
    );
  }
  return inflight.get(ref.id);
}

// Foto de perfil: 1 pedaço (≤40KB) numa chave ESTÁVEL por pessoa. A API não apaga docs, então
// trocar/remover sobrescreve a mesma chave: avatares ocupam no máximo 2 docs da cota, sempre.
const AVATAR_LADDER = [
  [256, 0.7],
  [256, 0.5],
  [200, 0.5],
  [160, 0.4],
];
const AVATAR_MAX = 40000;
const avatarKey = (who) => `avatar-${who}`;
const avatarRef = (who, photoId) => ({ id: photoId, key: avatarKey(who), n: 1 });

function dropLocal(id) {
  try {
    const file = fileFor(id);
    if (file.exists) file.delete();
  } catch (_error) {
    // arquivo preso: só ocupa espaço
  }
}

/** Escolhe (recorte quadrado), reduz e sobe. Só depois de subir a referência entra no bag. null = cancelou; lança se falhar. */
export async function setAvatar(code, who, updateBag) {
  if (!photosAvailable()) return null;
  const res = await mods.picker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 1,
  });
  if (res.canceled || !res.assets || !res.assets[0]) return null;
  const bytes = await compress(res.assets[0], AVATAR_LADDER, AVATAR_MAX);
  if (bytes.length > AVATAR_MAX) throw new Error('foto grande demais');
  const id = uid();
  saveLocal(id, bytes);
  let prev = null;
  try {
    await putPhotoChunk(code, avatarKey(who), 0, bytes);
    await updateBag((bag) => {
      const old = bag.avatars && bag.avatars[who];
      prev = old && old.photoId;
      return { ...bag, avatars: { ...bag.avatars, [who]: { photoId: id, updatedAt: Date.now() } } };
    });
  } catch (error) {
    dropLocal(id);
    throw error;
  }
  if (prev) dropLocal(prev);
  return { id };
}

/** Lápide no bag (propaga e não ressuscita) + sobrescreve o doc da nuvem com 1 byte (não fica foto velha lá). */
export async function clearAvatar(code, who, updateBag) {
  let prev = null;
  await updateBag((bag) => {
    const old = bag.avatars && bag.avatars[who];
    prev = old && old.photoId;
    return { ...bag, avatars: { ...bag.avatars, [who]: { photoId: null, updatedAt: Date.now() } } };
  });
  if (prev && photosAvailable()) dropLocal(prev);
  try {
    await putPhotoChunk(code, avatarKey(who), 0, new Uint8Array(1));
  } catch (_error) {
    // sem rede: a lápide já saiu no bag; o doc velho só fica cifrado lá
  }
}

/** Cache por photoId (poll não rebaixa); só baixa quando o id muda. null = ainda não deu. */
export function fetchAvatar(code, who, photoId) {
  return fetchPhoto(code, avatarRef(who, photoId));
}
