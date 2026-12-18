import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({ handleNotification: async () => ({
  shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false,
}) });
export async function setReminders(enabled: boolean) {
  if (enabled) {
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('finance', { name: 'Finance reminders', importance: Notifications.AndroidImportance.DEFAULT });
    const permission = await Notifications.requestPermissionsAsync();
    if (!permission.granted) throw new Error('Notification permission was denied.');
  }
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(scheduled.filter(n => n.content.data?.nemoReminder === true).map(n => Notifications.cancelScheduledNotificationAsync(n.identifier)));
  if (enabled) {
    await Notifications.scheduleNotificationAsync({
      content: { title:'Nemo budget check-in', body:'Review your spending and savings goals.', data:{nemoReminder:true, screen:'budgets'} },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour:9, minute:0, channelId:'finance' },
    });
  }
}
