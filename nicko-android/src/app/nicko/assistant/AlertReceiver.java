package app.nicko.assistant;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.HashSet;
import java.util.Set;

/**
 * Timers and reminders for while NICKO is closed. The page sends the full
 * list of upcoming alerts whenever it changes (syncAll); each gets its own
 * AlarmManager alarm, and when one goes off this posts the notification. While
 * NICKO is open on screen the page rings for itself, so nothing is posted.
 * The list is kept in SharedPreferences so BootReceiver can set the alarms
 * again after the phone restarts.
 */
public class AlertReceiver extends BroadcastReceiver {

    static final String PREFS = "nicko";
    static final String KEY = "alerts";
    static final String CHANNEL_ID = "nicko-alerts";

    @Override
    public void onReceive(Context context, Intent intent) {
        String id = intent.getStringExtra("id");
        String title = intent.getStringExtra("title");
        String text = intent.getStringExtra("text");
        if (id == null || title == null) return;
        if (MainActivity.inForeground) return;

        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        ensureChannel(nm);

        Intent open = new Intent(context, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent tap = PendingIntent.getActivity(context, 0, open, flags());

        Notification.Builder b = newBuilder(context);
        b.setContentTitle(title)
                .setContentText(text == null ? "" : text)
                .setSmallIcon(R.drawable.ic_stat_nicko)
                .setColor(Color.rgb(0x2A, 0x3C, 0xFF))
                .setCategory(Notification.CATEGORY_ALARM)
                .setAutoCancel(true)
                .setContentIntent(tap);
        if (Build.VERSION.SDK_INT < 26) {
            // Before channels, each notification asked for its own sound and urgency.
            b.setDefaults(Notification.DEFAULT_ALL).setPriority(Notification.PRIORITY_HIGH);
        }
        try {
            nm.notify(id.hashCode(), b.build());
        } catch (Exception e) {
            // notifications turned off since; nothing to do
        }
    }

    private static int flags() {
        return PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
    }

    private static PendingIntent pending(Context ctx, String id, String title, String text) {
        Intent i = new Intent(ctx, AlertReceiver.class);
        // A distinct data URI per alert keeps each PendingIntent (and alarm) separate.
        i.setData(Uri.parse("nicko://alert/" + Uri.encode(id)));
        i.putExtra("id", id);
        i.putExtra("title", title);
        i.putExtra("text", text);
        return PendingIntent.getBroadcast(ctx, 0, i, flags());
    }

    /** Replaces every scheduled alert with the list in json: [{id, at, title, text}]. */
    static void syncAll(Context ctx, String json) {
        SharedPreferences prefs = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        Set<String> keep = new HashSet<>();
        JSONArray list;
        try {
            list = new JSONArray(json);
        } catch (Exception e) {
            return;
        }
        long now = System.currentTimeMillis();
        for (int k = 0; k < list.length(); k++) {
            JSONObject a = list.optJSONObject(k);
            if (a == null) continue;
            String id = a.optString("id", "");
            long at = a.optLong("at", 0);
            if (id.isEmpty() || at <= now) continue;
            keep.add(id);
            schedule(ctx, am, id, at, a.optString("title", "NICKO"), a.optString("text", ""));
        }
        // Cancel whatever was scheduled before and is no longer on the list.
        try {
            JSONArray old = new JSONArray(prefs.getString(KEY, "[]"));
            for (int k = 0; k < old.length(); k++) {
                JSONObject a = old.optJSONObject(k);
                String id = a == null ? "" : a.optString("id", "");
                if (!id.isEmpty() && !keep.contains(id)) am.cancel(pending(ctx, id, "", ""));
            }
        } catch (Exception e) {
            // nothing usable was saved
        }
        prefs.edit().putString(KEY, list.toString()).apply();
    }

    /** Sets the saved alerts again; used after a restart, when Android forgets every alarm. */
    static void rescheduleSaved(Context ctx) {
        SharedPreferences prefs = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        syncAll(ctx, prefs.getString(KEY, "[]"));
    }

    // Exact alarms where Android allows them (a timer should ring on the
    // second), otherwise the inexact kind, which may be a few minutes late.
    private static void schedule(Context ctx, AlarmManager am, String id, long at, String title, String text) {
        PendingIntent pi = pending(ctx, id, title, text);
        boolean exact = true;
        if (Build.VERSION.SDK_INT >= 31) {
            try {
                exact = (Boolean) AlarmManager.class.getMethod("canScheduleExactAlarms").invoke(am);
            } catch (Exception e) {
                exact = false;
            }
        }
        try {
            if (exact) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
            else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        } catch (SecurityException e) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        }
    }

    // The (Context, channelId) constructor is API 26+; the app compiles
    // against an older SDK (see build.sh), so it's reached by reflection.
    @SuppressWarnings("deprecation")
    private static Notification.Builder newBuilder(Context context) {
        if (Build.VERSION.SDK_INT >= 26) {
            try {
                return Notification.Builder.class.getConstructor(Context.class, String.class).newInstance(context, CHANNEL_ID);
            } catch (Exception e) {
                // fall through to the older constructor
            }
        }
        return new Notification.Builder(context);
    }

    // NotificationChannel is API 26+, reached by reflection for the same reason.
    private static void ensureChannel(NotificationManager nm) {
        if (Build.VERSION.SDK_INT < 26) return;
        try {
            Class<?> channelClass = Class.forName("android.app.NotificationChannel");
            Object existing = NotificationManager.class.getMethod("getNotificationChannel", String.class).invoke(nm, CHANNEL_ID);
            if (existing != null) return;
            Object channel = channelClass.getConstructor(String.class, CharSequence.class, int.class)
                    .newInstance(CHANNEL_ID, "Timers and reminders", 4 /* IMPORTANCE_HIGH: sound and a pop-up */);
            channelClass.getMethod("setDescription", String.class)
                    .invoke(channel, "Rings when a NICKO timer finishes or a reminder is due while NICKO is closed");
            channelClass.getMethod("enableVibration", boolean.class).invoke(channel, true);
            NotificationManager.class.getMethod("createNotificationChannel", channelClass).invoke(nm, channel);
        } catch (Exception e) {
            // best effort; the notification still shows, just without a named channel
        }
    }
}
