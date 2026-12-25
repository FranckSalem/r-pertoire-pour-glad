package cd.salem.glad;

import java.util.ArrayList;
import java.util.Calendar;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

/** Calcule quels rappels tombent dans un intervalle, à partir de l'état enregistré. Aucun appel Android. */
final class Planner {
  static final class Event {
    long at;
    String id, kind, cat, title, text, key, day;
    boolean alarm;
  }

  private static final long MIN = 60000L;

  static String iso(Calendar c) {
    return String.format(java.util.Locale.US, "%04d-%02d-%02d",
        c.get(Calendar.YEAR), c.get(Calendar.MONTH) + 1, c.get(Calendar.DAY_OF_MONTH));
  }

  /** 1 = lundi … 7 = dimanche. */
  static int dow(Calendar c) {
    return (c.get(Calendar.DAY_OF_WEEK) + 5) % 7 + 1;
  }

  /** Lundi de la semaine à préparer : celle qui suit la date donnée. */
  static String weekKey(long at) {
    Calendar c = Calendar.getInstance();
    c.setTimeInMillis(at);
    c.add(Calendar.DAY_OF_MONTH, 8 - dow(c));
    return iso(c);
  }

  static long local(String s) {
    Calendar c = Calendar.getInstance();
    c.clear();
    c.set(Integer.parseInt(s.substring(0, 4)), Integer.parseInt(s.substring(5, 7)) - 1,
        Integer.parseInt(s.substring(8, 10)), Integer.parseInt(s.substring(11, 13)),
        Integer.parseInt(s.substring(14, 16)));
    return c.getTimeInMillis();
  }

  static boolean listSent(JSONObject st, String key) {
    JSONObject all = st.optJSONObject("lists");
    JSONObject l = all == null ? null : all.optJSONObject(key);
    return l != null && l.optLong("sentAt") > 0;
  }

  static JSONObject com(JSONObject st, String id) {
    JSONArray a = st.optJSONArray("coms");
    for (int i = 0; a != null && i < a.length(); i++)
      if (id.equals(a.optJSONObject(i).optString("id"))) return a.optJSONObject(i);
    return null;
  }

  /** Vrai si le rappel n'a plus lieu d'être : liste envoyée, communiqué lancé, tâche faite ce jour-là. */
  static boolean settled(JSONObject st, String kind, String cat, String id, String key, String day) {
    if ("com".equals(kind)) {
      JSONObject c = com(st, id);
      return c == null || c.optLong("doneAt") > 0;
    }
    if ("repertoire".equals(cat)) return listSent(st, key);
    JSONObject done = st.optJSONObject("done");
    return done != null && day.equals(done.optString(id));
  }

  /** Rappels dont l'heure est dans ]from, to], triés. */
  static List<Event> between(JSONObject st, long from, long to) {
    List<Event> out = new ArrayList<Event>();
    JSONArray rules = st.optJSONArray("rules");
    if (rules != null && to > from) {
      Calendar d = Calendar.getInstance();
      d.setTimeInMillis(from);
      d.set(Calendar.HOUR_OF_DAY, 0); d.set(Calendar.MINUTE, 0); d.set(Calendar.SECOND, 0); d.set(Calendar.MILLISECOND, 0);
      for (; d.getTimeInMillis() <= to; d.add(Calendar.DAY_OF_MONTH, 1)) {
        String day = iso(d);
        for (int i = 0; i < rules.length(); i++) {
          JSONObject r = rules.optJSONObject(i);
          if (r == null || !r.optBoolean("on", true)) continue;
          String date = r.optString("date", "");
          if (date.length() > 0 ? !date.equals(day) : !has(r.optJSONArray("days"), dow(d))) continue;
          JSONArray times = r.optJSONArray("times");
          for (int k = 0; times != null && k < times.length(); k++) {
            long at = local(day + "T" + times.optString(k));
            if (at <= from || at > to) continue;
            Event e = new Event();
            e.at = at; e.id = r.optString("id"); e.kind = "rule"; e.cat = r.optString("cat");
            e.title = r.optString("title"); e.text = r.optString("text"); e.alarm = r.optBoolean("alarm");
            e.key = weekKey(at); e.day = day;
            if (!settled(st, e.kind, e.cat, e.id, e.key, e.day)) out.add(e);
          }
        }
      }
    }
    JSONArray coms = st.optJSONArray("coms");
    for (int i = 0; coms != null && i < coms.length(); i++) {
      JSONObject c = coms.optJSONObject(i);
      String when = c.optString("at", "");
      if (when.length() < 16 || c.optLong("doneAt") > 0) continue;
      long at = local(when);
      JSONArray before = c.optJSONArray("before");
      for (int k = 0; before != null && k < before.length(); k++) {
        int m = before.optInt(k);
        if (m > 0) addCom(out, c, at - m * MIN, m, from, to);
      }
      addCom(out, c, at, 0, from, to);
      addCom(out, c, at + 30 * MIN, -30, from, to);
    }
    JSONArray sn = st.optJSONArray("snoozes");
    for (int i = 0; sn != null && i < sn.length(); i++) {
      JSONObject s = sn.optJSONObject(i);
      Event e = new Event();
      e.at = s.optLong("at"); e.id = s.optString("id"); e.kind = s.optString("kind"); e.cat = s.optString("cat");
      e.title = s.optString("title"); e.text = s.optString("text"); e.key = s.optString("key"); e.day = s.optString("day");
      e.alarm = s.optBoolean("alarm");
      if (e.at > from && e.at <= to && !settled(st, e.kind, e.cat, e.id, e.key, e.day)) out.add(e);
    }
    Collections.sort(out, new Comparator<Event>() {
      public int compare(Event a, Event b) { return a.at < b.at ? -1 : a.at > b.at ? 1 : 0; }
    });
    return out;
  }

  private static void addCom(List<Event> out, JSONObject c, long at, int before, long from, long to) {
    if (at <= from || at > to) return;
    Event e = new Event();
    e.at = at; e.id = c.optString("id"); e.kind = "com"; e.cat = "communique"; e.alarm = c.optBoolean("alarm") && before <= 0;
    String t = c.optString("title");
    e.title = before == 0 ? "À lancer maintenant : " + t : before > 0 ? "Communiqué " + ahead(before) + " : " + t : "Pas encore lancé : " + t;
    e.text = c.optString("text"); e.key = ""; e.day = "";
    out.add(e);
  }

  static String ahead(int min) {
    return min == 1440 ? "demain" : min % 60 == 0 ? "dans " + (min / 60) + " h" : "dans " + min + " min";
  }

  private static boolean has(JSONArray a, int v) {
    for (int i = 0; a != null && i < a.length(); i++) if (a.optInt(i) == v) return true;
    return false;
  }

  /** Les prochains rappels. Les communiqués lointains sont trouvés même à plusieurs mois. */
  static List<Event> next(JSONObject st, long now, int max) {
    List<Event> l = between(st, now, now + 15L * 24 * 60 * MIN);
    if (l.size() < max) l = between(st, now, now + 400L * 24 * 60 * MIN);
    return l.size() > max ? new ArrayList<Event>(l.subList(0, max)) : l;
  }

  /** Un seul rappel par sujet : après une coupure, on ne montre que le plus récent. */
  static List<Event> latest(List<Event> l) {
    Map<String, Event> m = new HashMap<String, Event>();
    for (Event e : l) m.put(e.id, e);
    return new ArrayList<Event>(m.values());
  }

  static String left(long ms) {
    long m = Math.max(0, ms / MIN), h = m / 60;
    if (h >= 24) return (h / 24) + " j " + (h % 24) + " h";
    return h > 0 ? h + " h " + String.format(java.util.Locale.US, "%02d", m % 60) : m + " min";
  }

  /** Texte affiché dans la notification, selon la situation du moment. */
  static String body(JSONObject st, Event e, long now) {
    if ("com".equals(e.kind)) return e.text.length() > 0 ? e.text : "Ouvre l'application pour l'envoyer à l'équipe.";
    if ("repertoire".equals(e.cat)) {
      JSONObject all = st.optJSONObject("lists");
      JSONObject l = all == null ? null : all.optJSONObject(e.key);
      JSONArray s = l == null ? null : l.optJSONArray("songs");
      int n = s == null ? 0 : s.length();
      long end = local(e.key + "T00:00") - MIN;
      return "Il reste " + left(end - now) + " avant dimanche 23 h 59. "
          + (n == 0 ? "La liste est encore vide." : n == 1 ? "1 chant dans la liste, pas encore envoyée." : n + " chants dans la liste, pas encore envoyée.");
    }
    if ("communique".equals(e.cat)) {
      JSONArray c = st.optJSONArray("coms");
      int n = 0;
      String first = "";
      for (int i = 0; c != null && i < c.length(); i++)
        if (c.optJSONObject(i).optLong("doneAt") == 0) { if (n++ == 0) first = c.optJSONObject(i).optString("title"); }
      if (n > 0) return n == 1 ? "À lancer : " + first : n + " communiqués à lancer, dont : " + first;
    }
    if ("message".equals(e.cat)) {
      JSONObject m = messageOfDay(st, now);
      if (m != null) return "Idée du jour : " + m.optString("text");
    }
    return e.text;
  }

  static JSONObject messageOfDay(JSONObject st, long now) {
    JSONArray a = st.optJSONArray("messages");
    if (a == null || a.length() == 0) return null;
    long day = (now + java.util.TimeZone.getDefault().getOffset(now)) / 86400000L;
    return a.optJSONObject((int) (day % a.length()));
  }
}
