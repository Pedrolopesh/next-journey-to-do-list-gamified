import { useQueryClient } from '@tanstack/react-query';
import { type Href, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { logout } from '@/api/endpoints';
import { useMe } from '@/api/queries';
import { useSessionStore } from '@/auth/session-store';
import { Button } from '@/components/button';
import { TabScreen } from '@/components/tab-screen';
import { useFeedbackStore } from '@/features/feedback/feedback-store';
import { useAction } from '@/features/feedback/use-action';
import { useTourTarget } from '@/features/tour/tour-targets';
import { colors, fontSize, space } from '@/theme';

export default function ProfileScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: me } = useMe();
  const linksTarget = useTourTarget('profile-links');

  const { run, loading: signingOut } = useAction({
    name: 'auth.logout',
    success: t('auth.logoutSuccess'),
    error: () => t('auth.genericError'),
  });

  const signOut = (): Promise<boolean> =>
    run(async () => {
      const { refreshToken, clear } = useSessionStore.getState();
      // Revokes the session on the server (best effort) and clears the device either way
      if (refreshToken) await logout(refreshToken).catch(() => undefined);
      queryClient.clear();
      useFeedbackStore.getState().clear();
      await clear();
    });

  const menuButton = (label: string, href: Href) => (
    <Button
      label={label}
      variant="secondary"
      onPress={() => {
        router.push(href);
      }}
    />
  );

  return (
    <TabScreen title={t('tabs.profile')} debug={false}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <Text style={styles.name}>{me?.character?.name ?? me?.user.name ?? ''}</Text>
          {me?.character ? <Text style={styles.title}>{me.character.title}</Text> : null}
          {me ? (
            <Text style={styles.stats}>
              {t('profile.stats', {
                level: me.player.level,
                exp: me.player.expInLevel,
                next: me.player.expForNextLevel,
                coins: me.player.coins,
              })}
            </Text>
          ) : null}
        </View>

        <View ref={linksTarget} collapsable={false} style={styles.links}>
          {menuButton(t('profile.achievements'), '/achievements')}
          {menuButton(t('profile.history'), '/history')}
          {menuButton(t('profile.myStory'), '/story/timeline')}
        </View>
        {menuButton(t('profile.customize'), '/settings/character')}
        {menuButton(t('profile.settings'), '/settings')}
        <Button
          label={t('auth.logout')}
          variant="danger"
          loading={signingOut}
          onPress={() => void signOut()}
        />
      </ScrollView>
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  content: { gap: space[8], paddingBottom: space[40] },
  links: { gap: space[8] },
  card: { gap: space[4], paddingVertical: space[16] },
  name: { color: colors.text.primary, fontSize: fontSize[20], fontWeight: '600' },
  title: { color: colors.brand.primaryLight, fontSize: fontSize[13] },
  stats: { color: colors.text.secondary, fontSize: fontSize[13] },
});
