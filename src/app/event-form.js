import React, { useMemo } from 'react';
import { useLocalSearchParams } from 'expo-router';
import EventFormScreen from '../screens/EventFormScreen';

/**
 * Native (Expo Go / device): formSheet do Stack + formulário.
 * Web: ver event-form.web.js (@expo/ui BottomSheet).
 */
export default function EventFormRoute() {
  const params = useLocalSearchParams();
  const formKey = useMemo(
    () => [params.eventId || 'new', params.copyId || '', params.ideaTitle || '', params.ideaDate || ''].join('|'),
    [params.eventId, params.copyId, params.ideaTitle, params.ideaDate]
  );

  return <EventFormScreen key={formKey} />;
}
