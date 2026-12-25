package cd.salem.glad;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Après un redémarrage, une mise à jour ou un changement d'heure, Android oublie les alarmes : on les repose. */
public class BootReceiver extends BroadcastReceiver {
  @Override public void onReceive(Context c, Intent i) { Scheduler.tick(c); }
}
