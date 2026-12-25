package cd.salem.glad;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.net.Uri;
import org.json.JSONObject;

/** Affichage des rappels. Les canaux (Android 8+) passent par réflexion : le SDK de compilation est plus ancien. */
final class Notifs {
  static final String DOUX = "rappels1", FORT = "alarme1";

  static NotificationManager nm(Context c) {
    return (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
  }

  static void channels(Context c) {
    channel(c, DOUX, "Rappels", "Carillon court", R.raw.carillon, AudioAttributes.USAGE_NOTIFICATION, new long[] {0, 200, 120, 200});
    channel(c, FORT, "Alarmes", "Sonnerie longue, pour les derniers moments", R.raw.alarme, AudioAttributes.USAGE_ALARM,
        new long[] {0, 500, 300, 500, 900, 500, 300, 500, 900, 500, 300, 500});
  }

  private static void channel(Context c, String id, String name, String desc, int son, int usage, long[] vib) {
    try {
      Class<?> k = Class.forName("android.app.NotificationChannel");
      Object ch = k.getConstructor(String.class, CharSequence.class, int.class).newInstance(id, name, 4);
      k.getMethod("setDescription", String.class).invoke(ch, desc);
      k.getMethod("setSound", Uri.class, AudioAttributes.class).invoke(ch,
          Uri.parse("android.resource://" + c.getPackageName() + "/" + son),
          new AudioAttributes.Builder().setUsage(usage).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
      k.getMethod("enableVibration", boolean.class).invoke(ch, true);
      k.getMethod("setVibrationPattern", long[].class).invoke(ch, (Object) vib);
      NotificationManager.class.getMethod("createNotificationChannel", k).invoke(nm(c), ch);
    } catch (Exception e) { android.util.Log.e("Glad", "canal", e); }
  }

  static boolean allowed(Context c) {
    try { return (Boolean) NotificationManager.class.getMethod("areNotificationsEnabled").invoke(nm(c)); }
    catch (Exception e) { return true; }
  }

  static int nid(String id) { return id.hashCode() & 0x7fffffff; }

  static String page(Planner.Event e) {
    return "repertoire".equals(e.cat) ? "repertoire" : "communique".equals(e.cat) ? "communiques" : "message".equals(e.cat) ? "messages" : "rappels";
  }

  static void show(Context c, JSONObject st, Planner.Event e, long now) {
    channels(c);
    int n = nid(e.id);
    String body = Planner.body(st, e, now);
    Intent open = new Intent(c, MainActivity.class).setAction("ouvrir." + e.id)
        .putExtra("page", page(e)).putExtra("id", "com".equals(e.kind) ? e.id : "").putExtra("nid", n);
    int fl = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
    Notification.Builder b;
    try {
      b = Notification.Builder.class.getConstructor(Context.class, String.class).newInstance(c, e.alarm ? FORT : DOUX);
    } catch (Exception x) { b = new Notification.Builder(c); }
    String fait = "com".equals(e.kind) ? "C'est lancé" : "repertoire".equals(e.cat) ? "Liste envoyée" : "C'est fait";
    b.setSmallIcon(R.drawable.ic_note).setColor(0xFF0E3B39).setContentTitle(e.title).setContentText(body)
        .setStyle(new Notification.BigTextStyle().bigText(body))
        .setCategory(e.alarm ? Notification.CATEGORY_ALARM : Notification.CATEGORY_REMINDER)
        .setVisibility(Notification.VISIBILITY_PUBLIC).setWhen(e.at).setShowWhen(true).setAutoCancel(true)
        .setContentIntent(PendingIntent.getActivity(c, n, open, fl));
    if (!"test".equals(e.kind))
      b.addAction(0, fait, PendingIntent.getBroadcast(c, n, act(c, "FAIT", e), fl))
       .addAction(0, "Dans 30 min", PendingIntent.getBroadcast(c, n, act(c, "PLUS_TARD", e), fl));
    nm(c).notify(n, b.build());
  }

  private static Intent act(Context c, String a, Planner.Event e) {
    return new Intent(c, ReminderReceiver.class).setAction(a).putExtra("id", e.id).putExtra("kind", e.kind)
        .putExtra("cat", e.cat).putExtra("title", e.title).putExtra("text", e.text).putExtra("key", e.key)
        .putExtra("day", e.day).putExtra("alarm", e.alarm);
  }
}
