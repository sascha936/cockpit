/**
 * Hinweise beim Öffnen der App als Systembenachrichtigung.
 * EHRLICHE GRENZE: Ohne eigenen Push-Server kann eine Web-App auf dem iPhone keine
 * Benachrichtigungen zu einem späteren Zeitpunkt auslösen. Zuverlässige Erinnerungen
 * kommen deshalb aus Scriptable (aufgaben.js).
 */
export function notificationsSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator;
}

export function isStandalone(): boolean {
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export async function requestNotifyPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!notificationsSupported()) return 'unsupported';
  return Notification.requestPermission();
}

export async function showLocalNotification(title: string, body: string): Promise<boolean> {
  if (!notificationsSupported() || Notification.permission !== 'granted') return false;
  try {
    const reg = await navigator.serviceWorker.ready;
    await reg.showNotification(title, { body, tag: 'cockpit-offen', icon: './icons/icon-192.png' });
    return true;
  } catch {
    return false;
  }
}
