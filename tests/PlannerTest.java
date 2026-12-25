package cd.salem.glad;
import java.util.*;
import org.json.*;
public class PlannerTest {
  static int bad = 0;
  static void ok(String n, Object a, Object b) { boolean r = String.valueOf(a).equals(String.valueOf(b)); if (!r) bad++; System.out.println((r ? "OK    " : "ECHEC ") + n + (r ? "" : " : " + a + " au lieu de " + b)); }
  static long t(String s) { return Planner.local(s); }
  public static void main(String[] x) throws Exception {
    TimeZone.setDefault(TimeZone.getTimeZone("Africa/Kinshasa"));
    JSONObject st = new JSONObject("{rules:[{id:'r',cat:'repertoire',on:true,title:'Liste',days:[7],times:['13:00','23:40'],alarm:true},"
      + "{id:'m',cat:'message',on:true,title:'Msg',days:[6,7],times:['10:00','18:00']},{id:'off',cat:'autre',on:false,days:[1,2,3,4,5,6,7],times:['12:00']},"
      + "{id:'u',cat:'autre',on:true,date:'2027-01-02',days:[],times:['08:00']}],"
      + "coms:[{id:'c',title:'Tenue blanche',text:'x',at:'2026-12-26T12:00',before:[60,1440]}],messages:[{text:'A'},{text:'B'}],lists:{},done:{},snoozes:[]}");
    long ven = t("2026-12-25T13:00"), dim = t("2026-12-27T23:59");
    ok("semaine à préparer, vendredi", Planner.weekKey(ven), "2026-12-28");
    ok("semaine à préparer, dimanche 23:59", Planner.weekKey(dim), "2026-12-28");
    ok("semaine à préparer, lundi 00:00", Planner.weekKey(dim + 60000), "2027-01-04");
    ok("rappels du week-end", Planner.between(st, ven, dim).size(), 4 + 2 + 3);
    ok("premiers", Planner.next(st, ven, 1).get(0).title + "|" + Planner.next(st, ven, 2).get(1).title, "Msg|Communiqué dans 1 h : Tenue blanche");
    ok("heure exacte non répétée", Planner.between(st, t("2026-12-27T13:00"), t("2026-12-27T13:05")).size(), 0);
    ok("heure exacte incluse", Planner.between(st, t("2026-12-27T12:59"), t("2026-12-27T13:00")).size(), 1);
    ok("texte répertoire", Planner.body(st, Planner.between(st, t("2026-12-27T12:59"), t("2026-12-27T13:00")).get(0), t("2026-12-27T13:00")), "Il reste 10 h 59 avant dimanche 23 h 59. La liste est encore vide.");
    st.getJSONObject("lists").put("2026-12-28", new JSONObject("{songs:[{}],sentAt:5}"));
    ok("liste envoyée : silence", Planner.between(st, t("2026-12-27T00:00"), dim).size(), 2);
    ok("retour la semaine suivante", Planner.next(st, t("2026-12-27T18:30"), 9).size() > 3, true);
    st.getJSONObject("done").put("m", "2026-12-27");
    ok("fait pour dimanche seulement", Planner.between(st, t("2026-12-26T00:00"), dim).size(), 2 + 3 - 0);
    st.getJSONArray("coms").getJSONObject(0).put("doneAt", 9);
    ok("communiqué lancé : silence", Planner.between(st, ven, t("2026-12-26T23:00")).size(), 2);
    ok("rappel unique", Planner.between(st, t("2027-01-02T07:00"), t("2027-01-02T08:00")).size(), 1);
    ok("rappel unique, pas la semaine d'après", Planner.between(st, t("2027-01-09T07:00"), t("2027-01-09T08:00")).size(), 0);
    st.getJSONArray("snoozes").put(new JSONObject("{at:" + t("2026-12-28T09:30") + ",id:'m',kind:'rule',cat:'message',title:'Msg',day:'2026-12-28',key:''}"));
    ok("reporté", Planner.between(st, t("2026-12-28T09:00"), t("2026-12-28T10:00")).size(), 1);
    ok("après coupure : un par sujet", Planner.latest(Planner.between(st, t("2027-01-02T00:00"), t("2027-01-03T23:50"))).size(), 3);
    ok("état vide", Planner.next(new JSONObject(), ven, 3).size(), 0);
    if (bad > 0) System.exit(1);
  }
}
