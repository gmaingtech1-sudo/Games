package app.nicko.assistant;

import android.Manifest;
import android.app.Activity;
import android.app.NotificationManager;
import android.app.SearchManager;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.database.Cursor;
import android.graphics.Color;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraManager;
import android.media.AudioManager;
import android.net.Uri;
import android.os.BatteryManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Vibrator;
import android.provider.AlarmClock;
import android.provider.CalendarContract;
import android.provider.ContactsContract;
import android.provider.MediaStore;
import android.provider.Settings;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * NICKO for Android: one full-screen WebView running the NICKO web app, plus
 * the phone abilities a web page can't have.
 *
 * The app's files ship in the APK under assets/app and are served from a
 * private https address. Talking to Claude happens in the page itself (the
 * Anthropic SDK, with the user's own API key). window.AndroidHost is the
 * bridge the page's js/host.js looks for: speech recognition, text-to-speech,
 * phone actions through standard Android intents (the dialer, Messages, the
 * clock, the calendar, maps...), contacts lookup, and notifications for timers
 * and reminders. Answers and events go back through window.NickoHost.receive.
 */
public class MainActivity extends Activity {

    // Reserved for apps to serve their own files; it never reaches the network.
    private static final String ASSET_HOST = "appassets.androidplatform.net";
    private static final String START_URL = "https://" + ASSET_HOST + "/app/index.html";
    private static final int SHELL = Color.rgb(0x2A, 0x3C, 0xFF);
    private static final String POST_NOTIFICATIONS = "android.permission.POST_NOTIFICATIONS";
    private static final int MIC_CODE = 1;
    private static final int CONTACTS_CODE = 2;
    private static final int NOTIFY_CODE = 3;

    /** True while NICKO is on screen: then the page rings for alerts itself. */
    static volatile boolean inForeground;

    private WebView web;
    private SharedPreferences prefs;
    private Vibrator vibrator;
    private SpeechRecognizer recognizer;
    private boolean pendingListen;
    private TextToSpeech tts;
    private volatile boolean ttsReady;
    private int utterance;
    private final List<Object[]> pendingContacts = new ArrayList<>();
    private final List<Integer> pendingNotify = new ArrayList<>();

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        prefs = getSharedPreferences(AlertReceiver.PREFS, MODE_PRIVATE);
        vibrator = (Vibrator) getSystemService(VIBRATOR_SERVICE);

        web = new WebView(this);
        web.setBackgroundColor(SHELL);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        s.setSupportZoom(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);

        web.setWebViewClient(new AppClient());
        web.addJavascriptInterface(new Bridge(), "AndroidHost");
        setContentView(web);
        web.loadUrl(START_URL);

        // The voice starts up in the background; the page hears when it's ready.
        tts = new TextToSpeech(this, new TextToSpeech.OnInitListener() {
            @Override
            public void onInit(int status) {
                if (status != TextToSpeech.SUCCESS) return;
                try {
                    int r = tts.setLanguage(Locale.getDefault());
                    if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) tts.setLanguage(Locale.UK);
                } catch (Exception e) {
                    // keep the engine's default voice
                }
                tts.setOnUtteranceProgressListener(new Voice());
                ttsReady = true;
                send(msg("t", "tts", "ready", true));
            }
        });
    }

    @Override
    protected void onResume() {
        super.onResume();
        inForeground = true;
        web.onResume();
        send(msg("t", "resume"));
    }

    @Override
    protected void onPause() {
        inForeground = false;
        if (recognizer != null) recognizer.cancel();
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        if (recognizer != null) recognizer.destroy();
        if (tts != null) tts.shutdown();
        web.destroy();
        super.onDestroy();
    }

    // The page decides: close a popup, leave a tab, or call exitApp().
    @Override
    public void onBackPressed() {
        send(msg("t", "back"));
    }

    /* ---------- talking to the page ---------- */

    private static JSONObject msg(Object... kv) {
        JSONObject o = new JSONObject();
        try {
            for (int i = 0; i + 1 < kv.length; i += 2) o.put((String) kv[i], kv[i + 1]);
        } catch (JSONException e) {
            // keys are constants; never happens
        }
        return o;
    }

    private void send(JSONObject m) {
        final String js = "window.NickoHost&&NickoHost.receive(" + m.toString() + ")";
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                if (web != null) web.evaluateJavascript(js, null);
            }
        });
    }

    private void reply(int id, Object data) {
        send(msg("t", "reply", "id", id, "ok", true, "data", data == null ? JSONObject.NULL : data));
    }

    private void fail(int id, String error) {
        send(msg("t", "reply", "id", id, "ok", false, "error", error));
    }

    private boolean has(String permission) {
        return checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED;
    }

    /** Starts another app's screen; '' when it opened, or why it didn't. */
    private String launch(Intent i, String missing) {
        try {
            startActivity(i);
            return "";
        } catch (ActivityNotFoundException e) {
            return missing;
        } catch (SecurityException e) {
            return "Android didn't allow that.";
        } catch (Exception e) {
            return "That didn't work on this phone.";
        }
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(code, permissions, results);
        boolean granted = results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED;
        if (code == MIC_CODE) {
            if (granted && pendingListen) beginListening();
            else {
                send(msg("t", "listenError", "code", "denied"));
                send(msg("t", "listen", "state", "idle"));
            }
            pendingListen = false;
        } else if (code == CONTACTS_CODE) {
            final List<Object[]> todo = new ArrayList<>(pendingContacts);
            pendingContacts.clear();
            for (final Object[] p : todo) {
                if (!granted) {
                    fail((Integer) p[0], "The user hasn't allowed NICKO to read contacts. Ask for the number instead, or they can allow Contacts in Settings, Apps, NICKO.");
                    continue;
                }
                new Thread(new Runnable() {
                    @Override
                    public void run() {
                        lookUp((Integer) p[0], (String) p[1]);
                    }
                }).start();
            }
        } else if (code == NOTIFY_CODE) {
            List<Integer> ids = new ArrayList<>(pendingNotify);
            pendingNotify.clear();
            for (int id : ids) reply(id, notificationsOn());
        }
    }

    /* ---------- listening ---------- */

    private void beginListening() {
        if (!has(Manifest.permission.RECORD_AUDIO)) {
            pendingListen = true;
            requestPermissions(new String[] { Manifest.permission.RECORD_AUDIO }, MIC_CODE);
            return;
        }
        if (tts != null) tts.stop();
        try {
            if (recognizer == null) {
                recognizer = SpeechRecognizer.createSpeechRecognizer(this);
                recognizer.setRecognitionListener(new Ears());
            }
            Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
            i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, Locale.getDefault().toLanguageTag());
            i.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getPackageName());
            recognizer.startListening(i);
            send(msg("t", "listen", "state", "listening"));
        } catch (Exception e) {
            send(msg("t", "listenError", "code", "other"));
            send(msg("t", "listen", "state", "idle"));
        }
    }

    private final class Ears implements RecognitionListener {
        @Override public void onReadyForSpeech(Bundle params) {}
        @Override public void onBeginningOfSpeech() {}
        @Override public void onRmsChanged(float rmsdB) {}
        @Override public void onBufferReceived(byte[] buffer) {}
        @Override public void onEndOfSpeech() {}
        @Override public void onEvent(int eventType, Bundle params) {}

        @Override
        public void onPartialResults(Bundle b) {
            String t = first(b);
            if (t != null) send(msg("t", "partial", "text", t));
        }

        @Override
        public void onResults(Bundle b) {
            String t = first(b);
            if (t != null) send(msg("t", "final", "text", t));
            send(msg("t", "listen", "state", "idle"));
        }

        @Override
        public void onError(int error) {
            String code;
            switch (error) {
                case SpeechRecognizer.ERROR_NO_MATCH:
                case SpeechRecognizer.ERROR_SPEECH_TIMEOUT: code = "nomatch"; break;
                case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS: code = "denied"; break;
                case SpeechRecognizer.ERROR_NETWORK:
                case SpeechRecognizer.ERROR_NETWORK_TIMEOUT:
                case SpeechRecognizer.ERROR_SERVER: code = "network"; break;
                case SpeechRecognizer.ERROR_RECOGNIZER_BUSY: code = "busy"; break;
                default: code = "other"; // e.g. ERROR_CLIENT after a stop: nothing to say
            }
            send(msg("t", "listenError", "code", code));
            send(msg("t", "listen", "state", "idle"));
        }

        private String first(Bundle b) {
            ArrayList<String> r = b == null ? null : b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
            return r == null || r.isEmpty() ? null : r.get(0);
        }
    }

    private final class Voice extends UtteranceProgressListener {
        @Override public void onStart(String id) { send(msg("t", "speak", "state", "speaking")); }
        @Override public void onDone(String id) { if (!tts.isSpeaking()) send(msg("t", "speak", "state", "idle")); }
        @Override @SuppressWarnings("deprecation") public void onError(String id) { send(msg("t", "speak", "state", "idle")); }
        @Override public void onStop(String id, boolean interrupted) { send(msg("t", "speak", "state", "idle")); }
    }

    /* ---------- contacts ---------- */

    private void lookUp(int id, String name) {
        try {
            String like = "%" + name.replace("%", "").replace("_", "") + "%";
            Map<String, JSONObject> people = new LinkedHashMap<>();
            Cursor c = getContentResolver().query(ContactsContract.CommonDataKinds.Phone.CONTENT_URI,
                    new String[] {
                            ContactsContract.CommonDataKinds.Phone.CONTACT_ID,
                            ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME,
                            ContactsContract.CommonDataKinds.Phone.NUMBER,
                            ContactsContract.CommonDataKinds.Phone.TYPE,
                            ContactsContract.CommonDataKinds.Phone.LABEL },
                    ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME + " LIKE ?", new String[] { like },
                    ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME + " ASC");
            if (c != null) {
                try {
                    while (c.moveToNext() && people.size() <= 8) {
                        JSONObject p = person(people, c.getString(0), c.getString(1));
                        String label = ContactsContract.CommonDataKinds.Phone.getTypeLabel(getResources(), c.getInt(3), c.getString(4)).toString();
                        String number = c.getString(2);
                        JSONArray phones = p.getJSONArray("phones");
                        boolean seen = false;
                        String digits = number == null ? "" : number.replaceAll("[^0-9+]", "");
                        for (int i = 0; i < phones.length(); i++) {
                            if (phones.getJSONObject(i).getString("number").replaceAll("[^0-9+]", "").equals(digits)) seen = true;
                        }
                        if (!seen && number != null) phones.put(msg("number", number, "type", label));
                    }
                } finally {
                    c.close();
                }
            }
            Cursor e = getContentResolver().query(ContactsContract.CommonDataKinds.Email.CONTENT_URI,
                    new String[] {
                            ContactsContract.CommonDataKinds.Email.CONTACT_ID,
                            ContactsContract.Contacts.DISPLAY_NAME,
                            ContactsContract.CommonDataKinds.Email.ADDRESS },
                    ContactsContract.Contacts.DISPLAY_NAME + " LIKE ?", new String[] { like },
                    ContactsContract.Contacts.DISPLAY_NAME + " ASC");
            if (e != null) {
                try {
                    while (e.moveToNext() && people.size() <= 8) {
                        JSONObject p = person(people, e.getString(0), e.getString(1));
                        if (e.getString(2) != null) p.getJSONArray("emails").put(e.getString(2));
                    }
                } finally {
                    e.close();
                }
            }
            JSONArray out = new JSONArray();
            for (JSONObject p : people.values()) out.put(p);
            reply(id, out);
        } catch (Exception ex) {
            fail(id, "Couldn't read the contacts.");
        }
    }

    private static JSONObject person(Map<String, JSONObject> people, String key, String name) throws JSONException {
        JSONObject p = people.get(key);
        if (p == null) {
            p = new JSONObject();
            p.put("name", name);
            p.put("phones", new JSONArray());
            p.put("emails", new JSONArray());
            people.put(key, p);
        }
        return p;
    }

    /* ---------- notifications ---------- */

    private boolean notificationsOn() {
        if (Build.VERSION.SDK_INT >= 33 && !has(POST_NOTIFICATIONS)) return false;
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (nm == null) return true;
        // areNotificationsEnabled() is API 24; the app compiles against API 23 (see build.sh).
        try {
            return (Boolean) NotificationManager.class.getMethod("areNotificationsEnabled").invoke(nm);
        } catch (Exception e) {
            return true;
        }
    }

    /* ---------- files and links ---------- */

    /** Serves assets/ at https://appassets.androidplatform.net/ and hands every other link to the phone. */
    private final class AppClient extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            if (!ASSET_HOST.equals(url.getHost())) return null; // the Claude API, Google Fonts
            String path = url.getPath();
            if (path == null || path.contains("..")) return notFound();
            if (path.startsWith("/")) path = path.substring(1);
            try {
                InputStream in = getAssets().open(path);
                Map<String, String> headers = new HashMap<>();
                headers.put("Cache-Control", "no-cache");
                return new WebResourceResponse(mimeType(path), null, 200, "OK", headers, in);
            } catch (IOException e) {
                return notFound();
            }
        }

        @Override
        @SuppressWarnings("deprecation")
        public boolean shouldOverrideUrlLoading(WebView view, String url) {
            Uri uri = Uri.parse(url);
            if (ASSET_HOST.equals(uri.getHost())) return false;
            String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.ROOT);
            Intent i;
            if (scheme.equals("tel")) {
                i = new Intent(Intent.ACTION_DIAL, uri);
            } else if (scheme.equals("sms") || scheme.equals("smsto")) {
                // sms:NUMBER?body=TEXT, as the page writes it
                String part = uri.getSchemeSpecificPart();
                String number = part, body = null;
                int q = part.indexOf('?');
                if (q >= 0) {
                    number = part.substring(0, q);
                    body = Uri.parse("x://x?" + part.substring(q + 1)).getQueryParameter("body");
                }
                i = new Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:" + Uri.encode(number)));
                if (body != null) i.putExtra("sms_body", body);
            } else if (scheme.equals("mailto")) {
                i = new Intent(Intent.ACTION_SENDTO, uri);
            } else if (scheme.equals("intent") || scheme.equals("javascript") || scheme.equals("file") || scheme.equals("content")) {
                return true;
            } else {
                i = new Intent(Intent.ACTION_VIEW, uri);
            }
            launch(i, "");
            return true;
        }

        private WebResourceResponse notFound() {
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found",
                    new HashMap<String, String>(), new ByteArrayInputStream(new byte[0]));
        }

        private String mimeType(String path) {
            if (path.endsWith(".html")) return "text/html";
            if (path.endsWith(".js")) return "text/javascript";
            if (path.endsWith(".css")) return "text/css";
            if (path.endsWith(".png")) return "image/png";
            if (path.endsWith(".svg")) return "image/svg+xml";
            if (path.endsWith(".json") || path.endsWith(".webmanifest")) return "application/json";
            return "application/octet-stream";
        }
    }

    /* ---------- the bridge ---------- */

    /**
     * Exposed to the page as window.AndroidHost. Called on a WebView background
     * thread. Actions return '' when done, or a short reason they failed that
     * NICKO can pass on; slow ones (permission prompts) answer later by id.
     */
    private final class Bridge {

        @JavascriptInterface
        public void exitApp() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    moveTaskToBack(true);
                }
            });
        }

        @JavascriptInterface
        public void vibrate(String patternJson) {
            if (vibrator == null || !vibrator.hasVibrator()) return;
            try {
                JSONArray a = new JSONArray(patternJson);
                long[] p = new long[a.length() + 1];
                for (int i = 0; i < a.length(); i++) p[i + 1] = a.getLong(i);
                vibrator.vibrate(p, -1);
            } catch (Exception e) {
                vibrator.vibrate(200);
            }
        }

        // ---- voice ----

        @JavascriptInterface
        public boolean speechAvailable() {
            return SpeechRecognizer.isRecognitionAvailable(MainActivity.this);
        }

        @JavascriptInterface
        public void startListening() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    beginListening();
                }
            });
        }

        @JavascriptInterface
        public void stopListening() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (recognizer != null) recognizer.stopListening();
                }
            });
        }

        @JavascriptInterface
        public boolean ttsAvailable() {
            return ttsReady;
        }

        @JavascriptInterface
        public void speak(String text) {
            if (!ttsReady || text == null) return;
            int max = TextToSpeech.getMaxSpeechInputLength() - 1;
            if (text.length() > max) text = text.substring(0, max);
            tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "nicko-" + (++utterance));
        }

        @JavascriptInterface
        public void stopSpeaking() {
            if (ttsReady) tts.stop();
            send(msg("t", "speak", "state", "idle"));
        }

        // ---- calls, texts, email ----

        @JavascriptInterface
        public String dial(String number) {
            return launch(new Intent(Intent.ACTION_DIAL, Uri.parse("tel:" + Uri.encode(number))), "This phone has no dialer.");
        }

        @JavascriptInterface
        public String sms(String number, String body) {
            Intent i = new Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:" + Uri.encode(number)));
            i.putExtra("sms_body", body);
            return launch(i, "There's no messaging app on this phone.");
        }

        @JavascriptInterface
        public String email(String to, String subject, String body) {
            Intent i = new Intent(Intent.ACTION_SENDTO, Uri.parse("mailto:" + Uri.encode(to)));
            i.putExtra(Intent.EXTRA_EMAIL, new String[] { to });
            i.putExtra(Intent.EXTRA_SUBJECT, subject);
            i.putExtra(Intent.EXTRA_TEXT, body);
            return launch(i, "There's no email app on this phone.");
        }

        @JavascriptInterface
        public void findContacts(final int id, final String name) {
            if (!has(Manifest.permission.READ_CONTACTS)) {
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        pendingContacts.add(new Object[] { id, name });
                        if (pendingContacts.size() == 1) requestPermissions(new String[] { Manifest.permission.READ_CONTACTS }, CONTACTS_CODE);
                    }
                });
                return;
            }
            lookUp(id, name);
        }

        // ---- clock and calendar ----

        @JavascriptInterface
        public String setAlarm(int hour, int minute, String label, String daysJson) {
            Intent i = new Intent(AlarmClock.ACTION_SET_ALARM);
            i.putExtra(AlarmClock.EXTRA_HOUR, hour);
            i.putExtra(AlarmClock.EXTRA_MINUTES, minute);
            if (label != null && !label.isEmpty()) i.putExtra(AlarmClock.EXTRA_MESSAGE, label);
            try {
                JSONArray a = new JSONArray(daysJson);
                if (a.length() > 0) {
                    ArrayList<Integer> days = new ArrayList<>();
                    for (int k = 0; k < a.length(); k++) days.add(a.getInt(k)); // Calendar.SUNDAY = 1 ... SATURDAY = 7
                    i.putExtra(AlarmClock.EXTRA_DAYS, days);
                }
            } catch (JSONException e) {
                // a one-off alarm, then
            }
            i.putExtra(AlarmClock.EXTRA_SKIP_UI, true);
            return launch(i, "This phone's clock app doesn't take alarms from other apps.");
        }

        @JavascriptInterface
        public String addEvent(String title, double startMs, double endMs, boolean allDay, String location, String notes) {
            Intent i = new Intent(Intent.ACTION_INSERT).setData(CalendarContract.Events.CONTENT_URI);
            i.putExtra(CalendarContract.Events.TITLE, title);
            i.putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, (long) startMs);
            i.putExtra(CalendarContract.EXTRA_EVENT_END_TIME, (long) endMs);
            i.putExtra(CalendarContract.EXTRA_EVENT_ALL_DAY, allDay);
            if (location != null && !location.isEmpty()) i.putExtra(CalendarContract.Events.EVENT_LOCATION, location);
            if (notes != null && !notes.isEmpty()) i.putExtra(CalendarContract.Events.DESCRIPTION, notes);
            return launch(i, "There's no calendar app on this phone.");
        }

        @JavascriptInterface
        public void syncAlerts(String json) {
            AlertReceiver.syncAll(MainActivity.this, json);
        }

        @JavascriptInterface
        public boolean notifyPermission() {
            return notificationsOn();
        }

        @JavascriptInterface
        public void requestNotifyPermission(final int id) {
            if (Build.VERSION.SDK_INT < 33 || has(POST_NOTIFICATIONS)) {
                reply(id, notificationsOn());
                return;
            }
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    pendingNotify.add(id);
                    if (pendingNotify.size() == 1) requestPermissions(new String[] { POST_NOTIFICATIONS }, NOTIFY_CODE);
                }
            });
        }

        // ---- maps, apps, links, sharing ----

        @JavascriptInterface
        public String maps(String query, boolean navigate, String mode) {
            String q = Uri.encode(query);
            if (navigate && !"transit".equals(mode)) {
                String m = "walking".equals(mode) ? "w" : "cycling".equals(mode) ? "b" : "d";
                if (launch(new Intent(Intent.ACTION_VIEW, Uri.parse("google.navigation:q=" + q + "&mode=" + m)), "x").isEmpty()) return "";
            }
            if (navigate) {
                String travel = "walking".equals(mode) ? "walking" : "cycling".equals(mode) ? "bicycling" : "transit".equals(mode) ? "transit" : "driving";
                if (launch(new Intent(Intent.ACTION_VIEW, Uri.parse("https://www.google.com/maps/dir/?api=1&destination=" + q + "&travelmode=" + travel)), "x").isEmpty()) return "";
            }
            if (launch(new Intent(Intent.ACTION_VIEW, Uri.parse("geo:0,0?q=" + q)), "x").isEmpty()) return "";
            return launch(new Intent(Intent.ACTION_VIEW, Uri.parse("https://www.google.com/maps/search/?api=1&query=" + q)), "There's no maps app or browser on this phone.");
        }

        @JavascriptInterface
        public String openApp(String name) {
            PackageManager pm = getPackageManager();
            Intent main = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
            List<ResolveInfo> apps = pm.queryIntentActivities(main, 0);
            String want = squash(name);
            ResolveInfo best = null;
            int bestScore = 0;
            List<String> labels = new ArrayList<>();
            for (ResolveInfo r : apps) {
                if (r.activityInfo == null || getPackageName().equals(r.activityInfo.packageName)) continue;
                String label = String.valueOf(r.loadLabel(pm));
                labels.add(label);
                String have = squash(label);
                int score = have.equals(want) ? 4 : have.startsWith(want) ? 3 : have.contains(want) ? 2
                        : (!have.isEmpty() && want.contains(have) && have.length() > 2) ? 1 : 0;
                if (score > bestScore) {
                    bestScore = score;
                    best = r;
                }
            }
            if (best == null) {
                return msg("ok", false, "error", "No app called " + name + " is installed. Installed apps include: " + join(labels, 40)).toString();
            }
            Intent i = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
                    .setClassName(best.activityInfo.packageName, best.activityInfo.name)
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED);
            String label = String.valueOf(best.loadLabel(pm));
            String err = launch(i, label + " couldn't be opened.");
            return err.isEmpty() ? msg("ok", true, "label", label).toString() : msg("ok", false, "error", err).toString();
        }

        @JavascriptInterface
        public String openUrl(String url) {
            Uri u = Uri.parse(url);
            if (!"https".equals(u.getScheme()) && !"http".equals(u.getScheme())) return "Only web links can be opened.";
            return launch(new Intent(Intent.ACTION_VIEW, u), "There's no browser on this phone.");
        }

        @JavascriptInterface
        public String share(String text) {
            Intent send = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text);
            return launch(Intent.createChooser(send, "Share with"), "Nothing on this phone can share text.");
        }

        @JavascriptInterface
        public String playMusic(String query) {
            Intent i = new Intent(MediaStore.INTENT_ACTION_MEDIA_PLAY_FROM_SEARCH);
            i.putExtra(SearchManager.QUERY, query);
            i.putExtra(MediaStore.EXTRA_MEDIA_FOCUS, "vnd.android.cursor.item/*");
            if (launch(i, "x").isEmpty()) return "";
            return launch(new Intent(Intent.ACTION_VIEW, Uri.parse("https://music.youtube.com/search?q=" + Uri.encode(query))),
                    "There's no music app on this phone.");
        }

        // ---- phone settings ----

        @JavascriptInterface
        public String torch(boolean on) {
            try {
                CameraManager cm = (CameraManager) getSystemService(Context.CAMERA_SERVICE);
                for (String id : cm.getCameraIdList()) {
                    CameraCharacteristics ch = cm.getCameraCharacteristics(id);
                    Boolean flash = ch.get(CameraCharacteristics.FLASH_INFO_AVAILABLE);
                    Integer facing = ch.get(CameraCharacteristics.LENS_FACING);
                    if (Boolean.TRUE.equals(flash) && facing != null && facing == CameraCharacteristics.LENS_FACING_BACK) {
                        cm.setTorchMode(id, on);
                        return "";
                    }
                }
                return "This phone has no torch.";
            } catch (Exception e) {
                return "The torch is busy (another app may be using the camera).";
            }
        }

        @JavascriptInterface
        public String setVolume(int percent) {
            try {
                AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
                int max = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
                int v = Math.round(max * Math.max(0, Math.min(100, percent)) / 100f);
                am.setStreamVolume(AudioManager.STREAM_MUSIC, v, AudioManager.FLAG_SHOW_UI);
                return "";
            } catch (Exception e) {
                return "Android didn't allow the volume change (Do Not Disturb may be on).";
            }
        }

        @JavascriptInterface
        public String openSettings(String page) {
            List<Intent> tries = new ArrayList<>();
            boolean q = Build.VERSION.SDK_INT >= 29; // quick-toggle panels
            switch (page == null ? "" : page) {
                case "wifi":
                    if (q) tries.add(new Intent("android.settings.panel.action.WIFI"));
                    tries.add(new Intent(Settings.ACTION_WIFI_SETTINGS));
                    break;
                case "mobile_data":
                    if (q) tries.add(new Intent("android.settings.panel.action.INTERNET_CONNECTIVITY"));
                    tries.add(new Intent(Settings.ACTION_DATA_ROAMING_SETTINGS));
                    tries.add(new Intent(Settings.ACTION_WIRELESS_SETTINGS));
                    break;
                case "bluetooth": tries.add(new Intent(Settings.ACTION_BLUETOOTH_SETTINGS)); break;
                case "display": tries.add(new Intent(Settings.ACTION_DISPLAY_SETTINGS)); break;
                case "sound":
                    if (q) tries.add(new Intent("android.settings.panel.action.VOLUME"));
                    tries.add(new Intent(Settings.ACTION_SOUND_SETTINGS));
                    break;
                case "battery": tries.add(new Intent(Intent.ACTION_POWER_USAGE_SUMMARY)); break;
                case "location": tries.add(new Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS)); break;
                case "notifications": tries.add(new Intent("android.settings.NOTIFICATION_SETTINGS")); break;
                case "do_not_disturb":
                    tries.add(new Intent("android.settings.ZEN_MODE_SETTINGS"));
                    tries.add(new Intent(Settings.ACTION_SOUND_SETTINGS));
                    break;
                case "airplane_mode": tries.add(new Intent(Settings.ACTION_AIRPLANE_MODE_SETTINGS)); break;
                case "nicko":
                    tries.add(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName())));
                    break;
                default: break;
            }
            tries.add(new Intent(Settings.ACTION_SETTINGS));
            for (Intent i : tries) if (launch(i, "x").isEmpty()) return "";
            return "Settings couldn't be opened.";
        }

        @JavascriptInterface
        public String phoneStatus() {
            JSONObject o = new JSONObject();
            try {
                Intent b = registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
                if (b != null) {
                    int level = b.getIntExtra(BatteryManager.EXTRA_LEVEL, -1), scale = b.getIntExtra(BatteryManager.EXTRA_SCALE, 100);
                    int status = b.getIntExtra(BatteryManager.EXTRA_STATUS, -1);
                    if (level >= 0 && scale > 0) o.put("batteryPercent", Math.round(level * 100f / scale));
                    o.put("charging", status == BatteryManager.BATTERY_STATUS_CHARGING || status == BatteryManager.BATTERY_STATUS_FULL);
                }
                AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
                int max = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
                if (max > 0) o.put("mediaVolumePercent", Math.round(am.getStreamVolume(AudioManager.STREAM_MUSIC) * 100f / max));
                o.put("notificationsOn", notificationsOn());
                o.put("android", Build.VERSION.RELEASE);
                o.put("model", Build.MANUFACTURER + " " + Build.MODEL);
            } catch (Exception e) {
                // whatever was gathered
            }
            return o.toString();
        }
    }

    private static String squash(String s) {
        return s == null ? "" : s.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]", "");
    }

    private static String join(List<String> items, int max) {
        Set<String> seen = new HashSet<>();
        StringBuilder sb = new StringBuilder();
        for (String s : items) {
            if (seen.size() >= max || !seen.add(s)) continue;
            if (sb.length() > 0) sb.append(", ");
            sb.append(s);
        }
        return sb.toString();
    }
}
