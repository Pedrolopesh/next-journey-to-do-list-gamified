import { Redirect } from 'expo-router';

/** The browser has no reminder to turn on: this step only exists on the phone. */
export default function RemindersScreen() {
  return <Redirect href="/goal" />;
}
