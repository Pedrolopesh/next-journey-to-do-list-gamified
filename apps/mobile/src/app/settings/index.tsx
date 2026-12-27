import { useQueryClient } from '@tanstack/react-query';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { patchMe, sendAppEvent } from '@/api/endpoints';
import { queryKeys, showNextPending, useMe } from '@/api/queries';
import { Button } from '@/components/button';
import { ExportDataButton } from '@/components/export-data-button';
import { NavRow } from '@/components/nav-row';
import { Pills } from '@/components/pills';
import { ScreenFrame } from '@/components/screen-frame';
import { TextField } from '@/components/text-field';
import { useAudioStore } from '@/features/audio/audio-store';
import { useShell } from '@/features/desktop/shell-context';
import { useWide } from '@/features/desktop/use-desktop';
import { toast } from '@/features/feedback/toast-store';
import { parseNotifyTime } from '@/features/settings/notify-time';
import { syncDailyReminder } from '@/features/settings/reminder';
import { timezoneOptions } from '@/features/settings/timezones';
import { useTourStore } from '@/features/tour/tour-store';
import { colors, fontSize, space } from '@/theme';

/** Settings (RF-38): time zone, reminder, categories and about. */
export default function SettingsScreen() {
  const { t } = useTranslation();
  const wide = useWide();
  const router = useRouter();
  // On desktop the side menu already leads to the other account pages
  const desktop = useShell() !== null;
  const queryClient = useQueryClient();
  const { data: me } = useMe();
  const deviceZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const [notify, setNotify] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const apply = async (body: Parameters<typeof patchMe>[0], success: string): Promise<void> => {
    setSaving(true);
    setMessage(null);
    try {
      queryClient.setQueryData(queryKeys.me, await patchMe(body));
      // The user's "day" changes with the time zone: reloads everything that depends on it
      void queryClient.invalidateQueries();
      setMessage(success);
      toast.success(success);
    } catch {
      setMessage(t('settings.saveFailed'));
      toast.error(t('settings.saveFailed'));
    } finally {
      setSaving(false);
    }
  };

  const audio = useAudioStore();
  const notifyValue = notify ?? me?.user.notifyAt ?? '';

  return (
    <ScreenFrame title={t('profile.settings')}>
      <View style={styles.group}>
        <Text style={styles.label}>{t('settings.timezone')}</Text>
        <Text style={styles.hint}>{t('settings.timezoneHint')}</Text>
        <Pills
          // A mouse has no swipe: on wide screens the zones wrap into rows
          scroll={!wide}
          label={t('settings.timezone')}
          value={me?.user.timezone ?? null}
          onChange={(zone) => {
            void apply({ timezone: zone }, t('settings.saved'));
          }}
          options={timezoneOptions(deviceZone).map((zone) => ({ value: zone, label: zone }))}
        />
      </View>

      <View style={styles.group}>
        <TextField
          label={t('settings.notifyAt')}
          value={notifyValue}
          onChangeText={setNotify}
          keyboardType="numbers-and-punctuation"
          placeholder="08:00"
          maxLength={5}
        />
        <Text style={styles.hint}>{t('settings.notifyHint')}</Text>
        <Button
          label={t('common.save')}
          variant="secondary"
          loading={saving}
          onPress={() => {
            const parsed = parseNotifyTime(notifyValue);
            if (!parsed.ok) {
              setMessage(t('settings.notifyInvalid'));
              toast.error(t('settings.notifyInvalid'));
              return;
            }
            void (async () => {
              await apply({ notifyAt: parsed.value }, t('settings.saved'));
              const allowed = await syncDailyReminder(parsed.value, { askPermission: true });
              if (!allowed) {
                setMessage(t('settings.notifyDenied'));
                toast.error(t('settings.notifyDenied'));
                return;
              }
              if (parsed.value) {
                // "Hora marcada" achievement: the server does not know about the reminder, which belongs to the device
                void sendAppEvent('reminder_enabled')
                  .then(() => showNextPending(queryClient))
                  .catch(() => undefined);
              }
            })();
          }}
        />
      </View>

      {message ? (
        <Text style={styles.message} accessibilityLiveRegion="polite">
          {message}
        </Text>
      ) : null}

      <View style={styles.group}>
        <Text style={styles.label}>{t('audio.title')}</Text>
        <Text style={styles.hint}>{t('audio.music')}</Text>
        <Pills
          label={t('audio.music')}
          value={audio.musicOn ? 'on' : 'off'}
          onChange={(value) => {
            audio.setMusicOn(value === 'on');
          }}
          options={[
            { value: 'on', label: t('audio.on') },
            { value: 'off', label: t('audio.off') },
          ]}
        />
        <Text style={styles.hint}>{t('audio.effects')}</Text>
        <Pills
          label={t('audio.effects')}
          value={audio.sfxOn ? 'on' : 'off'}
          onChange={(value) => {
            audio.setSfxOn(value === 'on');
          }}
          options={[
            { value: 'on', label: t('audio.on') },
            { value: 'off', label: t('audio.off') },
          ]}
        />
      </View>

      <View style={styles.menu}>
        <NavRow
          label={t('tour.replay')}
          onPress={() => {
            // Back to the Home first, so the tour starts over there
            router.dismissTo('/');
            useTourStore.getState().replay();
          }}
        />
        {desktop ? null : (
          <>
            <NavRow
              label={t('settings.categories')}
              onPress={() => {
                router.push('/settings/categories');
              }}
            />
            <NavRow
              label={t('sessions.title')}
              onPress={() => {
                router.push('/settings/sessions');
              }}
            />
            <NavRow
              label={t('tokens.title')}
              onPress={() => {
                router.push('/settings/tokens');
              }}
            />
            <NavRow
              label={t('credits.title')}
              onPress={() => {
                router.push('/settings/credits');
              }}
            />
            <NavRow
              label={t('legal.terms')}
              onPress={() => {
                router.push({ pathname: '/legal/[slug]', params: { slug: 'terms' } });
              }}
            />
            <NavRow
              label={t('legal.privacy')}
              onPress={() => {
                router.push({ pathname: '/legal/[slug]', params: { slug: 'privacy' } });
              }}
            />
          </>
        )}
        <ExportDataButton />
        {desktop ? null : (
          <NavRow
            label={t('settings.delete')}
            onPress={() => {
              router.push('/settings/delete-account');
            }}
          />
        )}
      </View>
      <Text style={styles.about}>
        {t('settings.about', {
          name: 'Next Journey',
          version: Constants.expoConfig?.version ?? '',
        })}
      </Text>
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  group: { gap: space[8] },
  menu: { gap: space[8] },
  label: { color: colors.text.secondary, fontSize: fontSize[13], fontWeight: '500' },
  hint: { color: colors.text.muted, fontSize: fontSize[12] },
  message: { color: colors.brand.primaryLight, fontSize: fontSize[13] },
  about: {
    color: colors.text.muted,
    fontSize: fontSize[12],
    textAlign: 'center',
    marginTop: space[16],
  },
});
