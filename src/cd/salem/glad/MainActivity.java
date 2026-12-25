package cd.salem.glad;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.provider.Settings;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

public class MainActivity extends Activity {
  private static MainActivity live;
  private WebView web;
  private boolean ready;
  private String go;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    Notifs.channels(this);
    web = new WebView(this);
    web.setBackgroundColor(0xFF0E3B39);
    web.getSettings().setJavaScriptEnabled(true);
    web.getSettings().setTextZoom(100);
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    web.addJavascriptInterface(new Pont(), "Native");
    web.setWebViewClient(new WebViewClient() {
      @Override public void onPageFinished(WebView v, String u) { ready = true; flush(); }
      @Override public boolean shouldOverrideUrlLoading(WebView v, String u) { return true; }
    });
    setContentView(web);
    web.loadUrl("file:///android_asset/index.html");
    take(getIntent());
    live = this;
  }

  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); take(i); flush(); }

  private void take(Intent i) {
    if (i == null || i.getStringExtra("page") == null) return;
    Notifs.nm(this).cancel(i.getIntExtra("nid", 0));
    try {
      go = "App.go(" + JSONObject.quote(i.getStringExtra("page")) + "," + JSONObject.quote(String.valueOf(i.getStringExtra("id"))) + ")";
    } catch (Exception e) { go = null; }
    i.removeExtra("page");
  }

  private void flush() {
    if (!ready || go == null) return;
    web.evaluateJavascript(go, null);
    go = null;
  }

  @Override protected void onResume() { super.onResume(); live = this; Scheduler.tick(this); changed(); }
  @Override public void onConfigurationChanged(android.content.res.Configuration n) {
    super.onConfigurationChanged(n);
    if (ready) web.evaluateJavascript("App.theme()", null);
  }
  @Override protected void onDestroy() { if (live == this) live = null; super.onDestroy(); }
  @Override public void onRequestPermissionsResult(int r, String[] p, int[] g) { changed(); }

  @Override public void onBackPressed() {
    web.evaluateJavascript("App.back()", new android.webkit.ValueCallback<String>() {
      public void onReceiveValue(String v) { if (!"true".equals(v)) moveTaskToBack(true); }
    });
  }

  /** L'état a changé hors de l'écran (bouton d'une notification) : la page se recharge depuis le fichier. */
  static void changed() {
    final MainActivity m = live;
    if (m == null) return;
    m.runOnUiThread(new Runnable() { public void run() {
      if (m.ready) m.web.evaluateJavascript("App.reload()", null);
    }});
  }

  final class Pont {
    @JavascriptInterface public String load() { return Store.raw(MainActivity.this); }

    @JavascriptInterface public boolean save(String json) {
      Scheduler.tick(MainActivity.this);
      boolean ok = Store.save(MainActivity.this, json);
      Scheduler.tick(MainActivity.this);
      return ok;
    }

    @JavascriptInterface public String next(int max) {
      JSONArray a = new JSONArray();
      try {
        List<Planner.Event> l = Planner.next(Store.load(MainActivity.this), System.currentTimeMillis(), max);
        for (Planner.Event e : l)
          a.put(new JSONObject().put("at", e.at).put("id", e.id).put("kind", e.kind).put("cat", e.cat).put("title", e.title).put("alarm", e.alarm));
      } catch (Exception e) { }
      return a.toString();
    }

    @JavascriptInterface public boolean dark() { return (getResources().getConfiguration().uiMode & 0x30) == 0x20; }

    @JavascriptInterface public void cancel(String id) { Notifs.nm(MainActivity.this).cancel(Notifs.nid(id)); }

    @JavascriptInterface public String status() {
      boolean bat = ((PowerManager) getSystemService(POWER_SERVICE)).isIgnoringBatteryOptimizations(getPackageName());
      return "{\"notifs\":" + Notifs.allowed(MainActivity.this) + ",\"batterie\":" + bat + "}";
    }

    @JavascriptInterface public void askNotifs() {
      runOnUiThread(new Runnable() { public void run() {
        android.content.SharedPreferences p = getSharedPreferences("horloge", 0);
        // Android n'affiche la question que deux fois ; ensuite il faut passer par les réglages.
        int n = p.getInt("demandes", 0);
        if (Build.VERSION.SDK_INT >= 33 && n < 2) {
          p.edit().putInt("demandes", n + 1).apply();
          requestPermissions(new String[] {"android.permission.POST_NOTIFICATIONS"}, 1);
        } else open(new Intent("android.settings.APP_NOTIFICATION_SETTINGS").putExtra("android.provider.extra.APP_PACKAGE", getPackageName()));
      }});
    }

    @JavascriptInterface public void askBattery() {
      open(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + getPackageName())));
    }

    @JavascriptInterface public void sounds() {
      open(new Intent("android.settings.APP_NOTIFICATION_SETTINGS").putExtra("android.provider.extra.APP_PACKAGE", getPackageName()));
    }

    @JavascriptInterface public void test(boolean loud) { Scheduler.test(MainActivity.this, loud, 5000); }

    @JavascriptInterface public void share(String text, boolean whatsapp) {
      Intent s = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text);
      if (whatsapp) {
        for (String p : new String[] {"com.whatsapp", "com.whatsapp.w4b"})
          try { startActivity(new Intent(s).setPackage(p)); return; } catch (ActivityNotFoundException e) { }
      }
      open(Intent.createChooser(s, "Envoyer à l'équipe"));
    }

    @JavascriptInterface public void copy(final String text) {
      runOnUiThread(new Runnable() { public void run() {
        ((ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("Glad", text));
      }});
    }

    @JavascriptInterface public void link(String url) {
      if (url.startsWith("https://") || url.startsWith("http://")) open(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
    }

    @JavascriptInterface public void bars(final String color, final boolean lightNav, final String nav) {
      runOnUiThread(new Runnable() { public void run() {
        getWindow().setStatusBarColor(android.graphics.Color.parseColor(color));
        getWindow().setNavigationBarColor(android.graphics.Color.parseColor(nav));
        getWindow().getDecorView().setSystemUiVisibility(lightNav ? 0x10 : 0);
      }});
    }
  }

  private void open(Intent i) {
    try { startActivity(i); } catch (Exception e) { android.util.Log.e("Glad", "ouvrir", e); }
  }
}
