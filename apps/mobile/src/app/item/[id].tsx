import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { toApiError } from '@/api/errors';
import { useDeleteItem, useItems, useUpdateItem } from '@/api/queries';
import { ItemForm } from '@/components/item-form';
import { useWide } from '@/features/desktop/use-desktop';
import { toast } from '@/features/feedback/toast-store';
import { colors, modalTop } from '@/theme';

function EditItemScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  // The item comes from the lists cache (daily, task or habit)
  const dailies = useItems('daily');
  const todos = useItems('todo');
  const habits = useItems('habit');
  const item =
    [...(dailies.data ?? []), ...(todos.data ?? []), ...(habits.data ?? [])].find(
      (entry) => entry.id === id,
    ) ?? null;
  const update = useUpdateItem();
  const remove = useDeleteItem();
  const [error, setError] = useState<string | null>(null);

  if (!item) {
    return (
      <View style={[styles.container, { paddingTop: modalTop(insets.top) }]}>
        <Text style={styles.message}>{t('itemForm.notFound')}</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: modalTop(insets.top) }]}>
      <ItemForm
        item={item}
        initialType={item.type}
        onClose={() => {
          router.back();
        }}
        submitting={update.isPending || remove.isPending}
        error={error}
        onSubmitCreate={() => undefined}
        onSubmitUpdate={(body) => {
          setError(null);
          update.mutate(
            { id: item.id, body },
            {
              onSuccess: () => {
                toast.success(t('itemForm.updated'));
                router.back();
              },
              onError: (cause) => {
                const message = toApiError(cause)?.message ?? t('itemForm.saveFailed');
                setError(message);
                toast.error(message);
              },
            },
          );
        }}
        onDelete={() => {
          setError(null);
          remove.mutate(item.id, {
            onSuccess: () => {
              toast.success(t('itemForm.deleted'));
              router.back();
            },
            onError: () => {
              setError(t('itemForm.saveFailed'));
              toast.error(t('itemForm.saveFailed'));
            },
          });
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg.base },
  message: { color: colors.text.secondary, padding: 24, textAlign: 'center' },
});

/** The wide layouts edit items in the board panel, so this phone modal sends them there. */
export default function EditItemRoute() {
  return useWide() ? <Redirect href="/" /> : <EditItemScreen />;
}
