package tj.darakhti.daromad;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

/** Дар вақти муайяншуда огоҳиномаи нақшаро нишон медиҳад; пахш — саҳифаи «Нақшаҳо». Баъд аз reboot огоҳиномаҳоро аз нав насб мекунад. */
public class PlanReceiver extends BroadcastReceiver {
    private static final String CHANNEL = "plans";

    @Override
    public void onReceive(Context ctx, Intent intent) {
        if (intent == null) return;
        if (Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction()) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(intent.getAction())) {
            PlanAlarms.restore(ctx);
            WorkAlarms.schedule(ctx);
            return;
        }
        if (intent.getLongExtra("id", 0) == 900_000_000L) WorkAlarms.normalize(ctx); // лимит расид: ба истироҳат мегузарем
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, "Нақшаҳо ва мақсадҳо", NotificationManager.IMPORTANCE_HIGH);
            ch.enableVibration(true);
            nm.createNotificationChannel(ch);
        }
        long id = intent.getLongExtra("id", 0);
        Intent open = new Intent(ctx, MainActivity.class);
        String route = intent.getStringExtra("route");
        if (route == null) route = "plans";
        if (!route.isEmpty()) open.putExtra("route", route);
        open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi = PendingIntent.getActivity(ctx, (int) (id % 1_000_000_000L), open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(ctx, CHANNEL) : new Notification.Builder(ctx);
        String body = intent.getStringExtra("body");
        b.setSmallIcon(android.R.drawable.ic_popup_reminder)
            .setContentTitle(intent.getStringExtra("title"))
            .setContentText(body == null || body.isEmpty() ? "Вақти иҷрои нақша расид" : body)
            .setContentIntent(pi)
            .setAutoCancel(true)
            .setCategory(Notification.CATEGORY_REMINDER)
            .setDefaults(Notification.DEFAULT_ALL);
        try { nm.notify((int) (id % 1_000_000_000L), b.build()); } catch (SecurityException ignored) { /* иҷозати огоҳинома нест */ }
    }
}
