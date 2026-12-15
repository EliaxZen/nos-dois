import { Platform, Share } from 'react-native';
import { eventsToIcs } from './ics';

/** Manda planos como .ics: web baixa o arquivo, celular abre o Share. Devolve true se saiu. */
export async function shareIcs(events, filename = 'nos-dois.ics') {
  const body = eventsToIcs(events);
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    try {
      const url = URL.createObjectURL(new Blob([body], { type: 'text/calendar' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return true;
    } catch (_error) {
      // cai no Share abaixo
    }
  }
  try {
    await Share.share({ message: body, title: filename });
    return true;
  } catch (_error) {
    return false;
  }
}
