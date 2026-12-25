package cd.salem.glad;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

/** Garde toujours une alarme système posée sur le prochain rappel. */
final class Scheduler {
  private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("horloge", 0); }

  /** Montre ce qui est dû depuis le dernier passage (12 h au plus, si le téléphone était éteint), puis pose la suite. */
  static synchronized void tick(Context c) {
    long now = System.currentTimeMillis();
    long last = prefs(c).getLong("vu", now);
    if (last > now) last = now;
    JSONObject st = Store.load(c);
    List<Planner.Event> due = Planner.latest(Planner.between(st, Math.max(last, now - 12 * 3600000L), now));
    for (Planner.Event e : due) Notifs.show(c, st, e, now);
    prefs(c).edit().putLong("vu", now).apply();
    prune(c, st, now);
    arm(c, st, now);
  }

  private static void prune(Context c, JSONObject st, long now) {
    JSONArray s = st.optJSONArray("snoozes");
    if (s == null || s.length() == 0) return;
    JSONArray keep = new JSONArray();
    for (int i = 0; i < s.length(); i++) if (s.optJSONObject(i).optLong("at") > now) keep.put(s.optJSONObject(i));
    if (keep.length() == s.length()) return;
    try { st.put("snoozes", keep); Store.save(c, st.toString()); MainActivity.changed(); } catch (Exception e) { }
  }

  private static void arm(Context c, JSONObject st, long now) {
    AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
    PendingIntent p = PendingIntent.getBroadcast(c, 1, new Intent(c, ReminderReceiver.class).setAction("SONNER"),
        PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    List<Planner.Event> l = Planner.next(st, now, 1);
    if (l.isEmpty()) { am.cancel(p); return; }
    set(c, am, l.get(0).at, l.get(0).alarm, p);
  }

  private static void set(Context c, AlarmManager am, long at, boolean loud, PendingIntent p) {
    try {
      if (loud) am.setAlarmClock(new AlarmManager.AlarmClockInfo(at, PendingIntent.getActivity(c, 2,
          new Intent(c, MainActivity.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE)), p);
      else am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p);
    } catch (SecurityException e) { am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p); }
  }

  static void test(Context c, boolean loud, long delay) {
    PendingIntent p = PendingIntent.getBroadcast(c, 3, new Intent(c, ReminderReceiver.class).setAction("ESSAI").putExtra("alarm", loud),
        PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    set(c, (AlarmManager) c.getSystemService(Context.ALARM_SERVICE), System.currentTimeMillis() + delay, loud, p);
  }
}
