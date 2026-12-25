package cd.salem.glad;

import android.content.Context;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import org.json.JSONObject;

/** L'état de l'application : un seul fichier JSON, partagé par l'écran et par les rappels. */
final class Store {
  static synchronized String raw(Context c) {
    File f = new File(c.getFilesDir(), "etat.json");
    if (!f.exists()) return "";
    try {
      FileInputStream in = new FileInputStream(f);
      try {
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        for (int n; (n = in.read(buf)) > 0; ) b.write(buf, 0, n);
        return b.toString("UTF-8");
      } finally { in.close(); }
    } catch (Exception e) { return ""; }
  }

  static JSONObject load(Context c) {
    try { return new JSONObject(raw(c)); } catch (Exception e) { return new JSONObject(); }
  }

  /** Écrit à côté puis renomme : une coupure de courant ne peut pas abîmer le fichier. */
  static synchronized boolean save(Context c, String json) {
    File f = new File(c.getFilesDir(), "etat.json"), t = new File(c.getFilesDir(), "etat.tmp");
    try {
      FileOutputStream o = new FileOutputStream(t);
      try { o.write(json.getBytes("UTF-8")); o.getFD().sync(); } finally { o.close(); }
      return t.renameTo(f);
    } catch (Exception e) { return false; }
  }
}
