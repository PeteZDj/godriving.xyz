import * as Linking from 'expo-linking';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { parseGoogleBridgeUrl } from '@/lib/googleBridge';
import { useGD } from '@/store';
import { C, font, radius } from '@/theme';
import { Txt } from '@/ui';

export default function AuthCallbackScreen() {
  const url = Linking.useURL();
  const searchParams = useLocalSearchParams<{ token?: string; id?: string; name?: string; email?: string; user?: string }>();
  const { signIn } = useGD();
  const [error, setError] = useState<string | null>(null);
  const handled = useRef(false);

  useEffect(() => {
    if (handled.current) return;

    const completeAuth = (payload: ReturnType<typeof parseGoogleBridgeUrl>) => {
      if (!payload || !payload.email || handled.current) return;
      handled.current = true;
      signIn(payload.name, payload.email, {
        city: payload.city,
        country: payload.country,
        provider: 'google',
      });
      router.replace('/');
    };

    // 1. Check Expo Router query params
    if (searchParams?.token) {
      const q = new URLSearchParams(searchParams as Record<string, string>).toString();
      const payload = parseGoogleBridgeUrl(`godriving://auth?${q}`);
      if (payload?.email) {
        completeAuth(payload);
        return;
      }
    }

    // 2. Check full Linking URL
    if (url) {
      const payload = parseGoogleBridgeUrl(url);
      if (payload?.email) {
        completeAuth(payload);
        return;
      }
    }

    // 3. Fallback on initial URL
    Linking.getInitialURL().then((initUrl) => {
      if (handled.current || !initUrl) return;
      const payload = parseGoogleBridgeUrl(initUrl);
      if (payload?.email) completeAuth(payload);
    }).catch(() => {});
  }, [url, searchParams, signIn]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!handled.current) {
        setError('Sign-in took too long or was incomplete. Please try again.');
      }
    }, 6000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={[styles.container, { backgroundColor: C.bg }]}>
      {error ? (
        <View style={styles.content}>
          <Txt f={font.bold} size={18} color={C.ink} style={{ textAlign: 'center', marginBottom: 8 }}>
            Sign-in didn't complete
          </Txt>
          <Txt f={font.body} size={14} color={C.ink2} style={{ textAlign: 'center', lineHeight: 20 }}>
            {error}
          </Txt>
          <Pressable
            onPress={() => router.replace('/login')}
            style={[styles.btn, { backgroundColor: C.brand }]}>
            <Txt f={font.bold} size={14} color={C.white}>
              Back to sign in
            </Txt>
          </Pressable>
        </View>
      ) : (
        <View style={styles.content}>
          <ActivityIndicator color={C.brand} size="large" />
          <Txt f={font.body} size={14} color={C.ink2} style={{ marginTop: 12 }}>
            Signing you in…
          </Txt>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  content: { alignItems: 'center', maxWidth: 320 },
  btn: { marginTop: 20, paddingHorizontal: 24, paddingVertical: 12, borderRadius: radius.pill },
});
