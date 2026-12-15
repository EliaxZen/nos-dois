import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { BottomSheet, Host, RNHostView } from '@expo/ui';
import EventFormScreen from '../screens/EventFormScreen';
import { colors } from '../theme';

export default function EventFormRouteWeb() {
  const params = useLocalSearchParams();
  const [presented, setPresented] = useState(true);
  const formKey = useMemo(
    () => [params.eventId || 'new', params.copyId || '', params.ideaTitle || '', params.ideaDate || ''].join('|'),
    [params.eventId, params.copyId, params.ideaTitle, params.ideaDate]
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Host style={{ flex: 1 }}>
        <BottomSheet
          isPresented={presented}
          onDismiss={() => {
            setPresented(false);
            // Link direto / F5 não tem histórico: volta pra agenda.
            if (router.canGoBack()) router.back();
            else router.replace('/home');
          }}
          snapPoints={['full']}
          showDragIndicator
          containerColor={colors.bg}
        >
          <RNHostView style={{ flex: 1, minHeight: 520 }}>
            <EventFormScreen key={formKey} />
          </RNHostView>
        </BottomSheet>
      </Host>
    </View>
  );
}
