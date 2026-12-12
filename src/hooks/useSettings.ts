import { usePreference } from '@/hooks/usePreference';

export function useOnboardingDone() {
  return usePreference<boolean>('onboardingDone', false);
}

export function useScanPrefs() {
  return usePreference<{ saveHistory: boolean; haptics: boolean }>('scanPrefs', { saveHistory: true, haptics: true });
}
