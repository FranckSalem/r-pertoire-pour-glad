package cd.salem.glad;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import org.json.JSONArray;
import org.json.JSONObject;

public class ReminderReceiver extends BroadcastReceiver {
  @Override public void onReceive(Context c, Intent i) {
    String a = String.valueOf(i.getAction());
    if ("ESSAI".equals(a)) {
      Planner.Event e = new Planner.Event();
      e.at = System.currentTimeMillis(); e.id = "essai"; e.kind = "test"; e.cat = "autre"; e.key = ""; e.day = "";
      e.alarm = i.getBooleanExtra("alarm", false);
      e.title = "Les rappels fonctionnent"; e.text = e.alarm ? "Voici la sonnerie d'alarme." : "Voici le son d'un rappel normal.";
      Notifs.show(c, new JSONObject(), e, e.at);
      return;
    }
    if ("FAIT".equals(a) || "PLUS_TARD".equals(a)) {
      try { apply(c, i, "FAIT".equals(a)); } catch (Exception e) { android.util.Log.e("Glad", "action", e); }
      Notifs.nm(c).cancel(Notifs.nid(i.getStringExtra("id")));
      MainActivity.changed();
    }
    Scheduler.tick(c);
  }

  static void apply(Context c, Intent i, boolean done) throws Exception {
    long now = System.currentTimeMillis();
    JSONObject st = Store.load(c);
    String id = i.getStringExtra("id"), kind = i.getStringExtra("kind"), cat = i.getStringExtra("cat"), key = i.getStringExtra("key");
    if (!done) {
      JSONArray s = st.optJSONArray("snoozes");
      if (s == null) st.put("snoozes", s = new JSONArray());
      s.put(new JSONObject().put("at", now + 30 * 60000L).put("id", id).put("kind", kind).put("cat", cat).put("key", key)
          .put("title", i.getStringExtra("title")).put("text", i.getStringExtra("text")).put("day", i.getStringExtra("day"))
          .put("alarm", i.getBooleanExtra("alarm", false)));
    } else if ("com".equals(kind)) {
      JSONObject m = Planner.com(st, id);
      if (m != null) m.put("doneAt", now);
    } else if ("repertoire".equals(cat)) {
      JSONObject all = st.optJSONObject("lists");
      if (all == null) st.put("lists", all = new JSONObject());
      JSONObject l = all.optJSONObject(key);
      if (l == null) all.put(key, l = new JSONObject().put("songs", new JSONArray()).put("note", ""));
      l.put("sentAt", now);
    } else {
      JSONObject d = st.optJSONObject("done");
      if (d == null) st.put("done", d = new JSONObject());
      d.put(id, i.getStringExtra("day"));
    }
    Store.save(c, st.toString());
  }
}
