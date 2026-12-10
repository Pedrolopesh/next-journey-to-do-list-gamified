import {
  IconCalendarCheck,
  IconChecklist,
  IconFlame,
  IconHome,
  IconUser,
} from '@tabler/icons-react-native';
import { Redirect, Tabs, usePathname } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useItems } from '@/api/queries';
import { AppTour } from '@/components/app-tour';
import { useWide } from '@/features/desktop/use-desktop';
import { colors, size } from '@/theme';

const ICON_STROKE = 1.75;
const LIST_PATHS = new Set(['/dailies', '/todos', '/habits']);

export default function TabsLayout() {
  const { t } = useTranslation();
  const desktop = useWide();
  // The desktop pages have their own navigation, and the board holds the three lists
  const path = usePathname();
  const board = desktop && (path === '/' || path === '/profile');
  const dailies = useItems('daily');
  const pending = dailies.data?.filter((item) => !item.doneToday).length ?? 0;

  // The wide layout has no separate lists: the board holds them, so a stale phone URL lands there
  if (desktop && LIST_PATHS.has(path)) return <Redirect href="/" />;

  return (
    <View style={{ flex: 1 }}>
      <Tabs
        detachInactiveScreens={false}
        screenOptions={{
          headerShown: false,
          // A phone fades between tabs; the wide layout swaps the page and fades its content in
          animation: desktop ? 'none' : 'fade',
          // All tabs mount at once: the first visit to each one does not wait for the banner to load
          lazy: desktop,
          sceneStyle: { backgroundColor: colors.bg.base },
          tabBarActiveTintColor: colors.brand.primaryLight,
          tabBarInactiveTintColor: colors.text.secondary,
          tabBarStyle: {
            backgroundColor: colors.bg.surface,
            borderTopColor: colors.border.subtle,
            height: size.navBarHeight,
            ...(board ? { display: 'none' as const } : {}),
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: t('tabs.home'),
            tabBarIcon: ({ color }) => (
              <IconHome color={color} size={size.iconSize} strokeWidth={ICON_STROKE} />
            ),
          }}
        />
        <Tabs.Screen
          name="dailies"
          options={{
            title: t('tabs.dailies'),
            ...(pending > 0 ? { tabBarBadge: pending } : {}),
            tabBarIcon: ({ color }) => (
              <IconCalendarCheck color={color} size={size.iconSize} strokeWidth={ICON_STROKE} />
            ),
          }}
        />
        <Tabs.Screen
          name="todos"
          options={{
            title: t('tabs.todos'),
            tabBarIcon: ({ color }) => (
              <IconChecklist color={color} size={size.iconSize} strokeWidth={ICON_STROKE} />
            ),
          }}
        />
        <Tabs.Screen
          name="habits"
          options={{
            title: t('tabs.habits'),
            tabBarIcon: ({ color }) => (
              <IconFlame color={color} size={size.iconSize} strokeWidth={ICON_STROKE} />
            ),
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: t('tabs.profile'),
            tabBarIcon: ({ color }) => (
              <IconUser color={color} size={size.iconSize} strokeWidth={ICON_STROKE} />
            ),
          }}
        />
      </Tabs>
      {/* Above the tabs, so the tour follows the person from one screen to another */}
      <AppTour />
    </View>
  );
}
