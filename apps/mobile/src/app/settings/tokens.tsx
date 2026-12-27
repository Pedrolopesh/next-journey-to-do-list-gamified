import {
  type CreatePersonalTokenResponse,
  DEFAULT_PERSONAL_TOKEN_EXPIRY_DAYS,
  PERSONAL_TOKEN_EXPIRY_DAYS,
  PERSONAL_TOKEN_SCOPES,
  type PersonalToken,
  type PersonalTokenScope,
} from '@nextjourney/contracts';
import { useQueryClient } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { createPersonalToken, revokePersonalToken } from '@/api/endpoints';
import { queryKeys, usePersonalTokens } from '@/api/queries';
import { Button } from '@/components/button';
import { Pills } from '@/components/pills';
import { ScreenFrame } from '@/components/screen-frame';
import { TextField } from '@/components/text-field';
import { describeError } from '@/features/feedback/error-message';
import { toast } from '@/features/feedback/toast-store';
import { useAction } from '@/features/feedback/use-action';
import { colors, fontSize, radius, space } from '@/theme';

/** Translation key of each scope: i18next reads ':' as a namespace separator, so the scope id cannot be a key. */
const SCOPE_LABEL: Record<PersonalTokenScope, string> = {
  'items:read': 'tokens.scope.itemsRead',
  'items:write': 'tokens.scope.itemsWrite',
  'categories:read': 'tokens.scope.categoriesRead',
  'categories:write': 'tokens.scope.categoriesWrite',
  'progress:read': 'tokens.scope.progressRead',
};

/** iOS has no generic "monospace" family. */
const MONOSPACE = Platform.select({ ios: 'Menlo', default: 'monospace' });

/** Short date, in the device language. */
const day = (iso: string): string =>
  new Date(iso).toLocaleDateString(undefined, { dateStyle: 'short' });

/**
 * Personal access tokens: create one for a script or an integration, see the ones that exist and
 * revoke them. The value of a new token is shown here once and is never kept: it lives only in this
 * screen's state until the person confirms they saved it.
 */
export default function TokensScreen() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { data: tokens, isError, isLoading, refetch } = usePersonalTokens();
  const [name, setName] = useState('');
  const [scopes, setScopes] = useState<PersonalTokenScope[]>([]);
  const [days, setDays] = useState<string>(String(DEFAULT_PERSONAL_TOKEN_EXPIRY_DAYS));
  const [created, setCreated] = useState<CreatePersonalTokenResponse | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  const create = useAction({
    name: 'tokens.create',
    success: t('tokens.created'),
    error: (cause) => describeError(cause, t, { TOKEN_LIMIT_REACHED: t('tokens.limitReached') }),
  });
  const revoke = useAction({
    name: 'tokens.revoke',
    success: t('tokens.revoked'),
    error: (cause) => describeError(cause, t),
  });

  const toggle = (scope: PersonalTokenScope): void => {
    setScopes((current) =>
      current.includes(scope) ? current.filter((item) => item !== scope) : [...current, scope],
    );
  };

  const canCreate = name.trim().length > 0 && scopes.length > 0;

  const submit = (): void => {
    void create
      .run(async () => {
        const response = await createPersonalToken({
          name: name.trim(),
          scopes,
          expiresInDays: Number(days) as (typeof PERSONAL_TOKEN_EXPIRY_DAYS)[number],
        });
        setCreated(response);
        setName('');
        setScopes([]);
        setDays(String(DEFAULT_PERSONAL_TOKEN_EXPIRY_DAYS));
      })
      .then(() => {
        // Also after a failure: a response that could not be read may still have created a token
        void queryClient.invalidateQueries({ queryKey: queryKeys.personalTokens });
      });
  };

  const revokeOne = (token: PersonalToken): void => {
    // A revoked token cannot come back: the first tap asks, the second one revokes
    if (confirmingId !== token.id) {
      setConfirmingId(token.id);
      return;
    }
    setConfirmingId(null);
    setRevokingId(token.id);
    void revoke
      .run(() => revokePersonalToken(token.id))
      .then((ok) => {
        setRevokingId(null);
        if (ok) void queryClient.invalidateQueries({ queryKey: queryKeys.personalTokens });
      });
  };

  const copy = (value: string): void => {
    Clipboard.setStringAsync(value).then(
      () => {
        toast.success(t('tokens.copied'));
      },
      () => {
        toast.error(t('tokens.copyFailed'));
      },
    );
  };

  return (
    <ScreenFrame title={t('tokens.title')}>
      <Text style={styles.hint}>{t('tokens.hint')}</Text>

      {created ? (
        <View style={styles.reveal} accessibilityLiveRegion="polite">
          <Text style={styles.name}>
            {t('tokens.revealTitle', { name: created.personalToken.name })}
          </Text>
          <Text style={styles.warning}>{t('tokens.revealWarning')}</Text>
          <Text selectable style={styles.secret}>
            {created.token}
          </Text>
          <Button
            label={t('tokens.copy')}
            onPress={() => {
              copy(created.token);
            }}
          />
          <Button
            label={t('tokens.savedIt')}
            variant="secondary"
            onPress={() => {
              setCreated(null);
            }}
          />
        </View>
      ) : null}

      {created ? null : (
        <View style={styles.group}>
          <Text style={styles.label}>{t('tokens.newTitle')}</Text>
          <TextField
            label={t('tokens.nameLabel')}
            value={name}
            onChangeText={setName}
            maxLength={60}
            placeholder={t('tokens.namePlaceholder')}
          />
          <Text style={styles.label}>{t('tokens.scopesLabel')}</Text>
          {PERSONAL_TOKEN_SCOPES.map((scope) => {
            const on = scopes.includes(scope);
            return (
              <Pressable
                key={scope}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={t(SCOPE_LABEL[scope])}
                onPress={() => {
                  toggle(scope);
                }}
                style={[styles.scope, on && styles.scopeOn]}
              >
                <Text style={styles.scopeMark}>{on ? '[x]' : '[ ]'}</Text>
                <Text style={styles.scopeText}>{t(SCOPE_LABEL[scope])}</Text>
              </Pressable>
            );
          })}
          <Text style={styles.label}>{t('tokens.expiryLabel')}</Text>
          <Pills
            label={t('tokens.expiryLabel')}
            value={days}
            onChange={setDays}
            options={PERSONAL_TOKEN_EXPIRY_DAYS.map((value) => ({
              value: String(value),
              label: t('tokens.expiryDays', { count: value }),
            }))}
          />
          <Button
            label={t('tokens.create')}
            loading={create.loading}
            disabled={!canCreate || revoke.loading}
            onPress={submit}
          />
          {canCreate ? null : <Text style={styles.hint}>{t('tokens.createHint')}</Text>}
        </View>
      )}

      <Text style={styles.label}>{t('tokens.listTitle')}</Text>
      {isError ? (
        <>
          <Text style={styles.hint}>{t('tokens.loadFailed')}</Text>
          <Button
            label={t('tokens.retry')}
            variant="secondary"
            onPress={() => {
              void refetch();
            }}
          />
        </>
      ) : isLoading || tokens === undefined ? (
        <Text style={styles.hint} accessibilityLiveRegion="polite">
          {t('tokens.loading')}
        </Text>
      ) : tokens.length === 0 ? (
        <Text style={styles.hint}>{t('tokens.empty')}</Text>
      ) : (
        tokens.map((token) => (
          <View key={token.id} style={styles.card}>
            <Text style={styles.name}>{token.name}</Text>
            <Text style={styles.meta}>{token.prefix}</Text>
            <Text style={styles.meta}>
              {token.scopes.map((scope) => t(SCOPE_LABEL[scope])).join(', ')}
            </Text>
            <Text style={styles.meta}>{t('tokens.expiresAt', { when: day(token.expiresAt) })}</Text>
            <Text style={styles.meta}>
              {token.lastUsedAt
                ? t('tokens.lastUse', { when: day(token.lastUsedAt) })
                : t('tokens.neverUsed')}
            </Text>
            <Button
              label={confirmingId === token.id ? t('tokens.revokeConfirm') : t('tokens.revoke')}
              variant="danger"
              loading={revoke.loading && revokingId === token.id}
              disabled={revoke.loading || create.loading}
              onPress={() => {
                revokeOne(token);
              }}
            />
          </View>
        ))
      )}
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  hint: { color: colors.text.secondary, fontSize: fontSize[13] },
  group: { gap: space[8] },
  label: { color: colors.text.primary, fontSize: fontSize[13], fontWeight: '600' },
  card: {
    gap: space[4],
    padding: space[12],
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border.strong,
    backgroundColor: colors.bg.surface,
  },
  reveal: {
    gap: space[8],
    padding: space[12],
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.border.strong,
    backgroundColor: colors.bg.surface,
  },
  name: { color: colors.text.primary, fontSize: fontSize[15], fontWeight: '600' },
  meta: { color: colors.text.muted, fontSize: fontSize[12] },
  warning: { color: colors.text.secondary, fontSize: fontSize[13] },
  secret: { color: colors.text.primary, fontSize: fontSize[12], fontFamily: MONOSPACE },
  scope: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    minHeight: 44,
    paddingHorizontal: space[12],
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border.strong,
  },
  scopeOn: { backgroundColor: colors.bg.surface },
  scopeMark: { color: colors.text.primary, fontSize: fontSize[13], fontFamily: MONOSPACE },
  scopeText: { color: colors.text.primary, fontSize: fontSize[13], flexShrink: 1 },
});
