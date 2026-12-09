import { Alert, Platform } from 'react-native';

function webText(title: string, message?: string) {
  return message ? `${title}\n\n${message}` : title;
}

/** Info dialog — works on native and web (`Alert.alert` is a no-op in browsers). */
export function showAlert(title: string, message?: string) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') window.alert(webText(title, message));
    return;
  }
  Alert.alert(title, message);
}

type ConfirmOptions = {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
};

/** Yes/No confirm — `window.confirm` on web, native `Alert` elsewhere. */
export function confirmAction(options: ConfirmOptions): Promise<boolean> {
  const {
    title,
    message,
    confirmLabel = 'OK',
    cancelLabel = 'Cancel',
    destructive = false,
  } = options;

  if (Platform.OS === 'web') {
    const ok =
      typeof window !== 'undefined' ? window.confirm(webText(title, message)) : true;
    return Promise.resolve(ok);
  }

  return new Promise((resolve) => {
    Alert.alert(title, message, [
      { text: cancelLabel, style: 'cancel', onPress: () => resolve(false) },
      {
        text: confirmLabel,
        style: destructive ? 'destructive' : 'default',
        onPress: () => resolve(true),
      },
    ]);
  });
}

type ActionAlertOptions = {
  title: string;
  message?: string;
  actionLabel: string;
  onAction: () => void;
  cancelLabel?: string;
};

/** Alert with a primary action (e.g. “Use library”) — confirm-style on web. */
export function showAlertWithAction(options: ActionAlertOptions) {
  const { title, message, actionLabel, onAction, cancelLabel = 'Cancel' } = options;

  if (Platform.OS === 'web') {
    const ok =
      typeof window !== 'undefined' ? window.confirm(webText(title, message)) : true;
    if (ok) onAction();
    return;
  }

  Alert.alert(title, message, [
    { text: cancelLabel, style: 'cancel' },
    { text: actionLabel, onPress: onAction },
  ]);
}
