import * as Linking from 'expo-linking';

export function authRedirectUrl() {
  const url = Linking.createURL('auth/callback');
  if (__DEV__) console.info('[Nemo auth redirect]', url);
  return url;
}
