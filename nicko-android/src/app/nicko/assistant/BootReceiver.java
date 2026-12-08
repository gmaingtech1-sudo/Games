package app.nicko.assistant;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/**
 * Android forgets every alarm when the phone restarts (and the app's alarms
 * when it is updated), so this sets NICKO's upcoming timers and reminders again.
 */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        String action = intent.getAction();
        if (Intent.ACTION_BOOT_COMPLETED.equals(action) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) {
            AlertReceiver.rescheduleSaved(context);
        }
    }
}
