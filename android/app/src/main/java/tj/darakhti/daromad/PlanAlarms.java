package tj.darakhti.daromad;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONObject;

/** Огоҳиномаҳои нақшаҳо: AlarmManager (дақиқ), рӯйхат дар SharedPreferences нигоҳ дошта мешавад, то баъд аз reboot аз нав сохта шавад. */
final class PlanAlarms {
    static final String PREFS = "plans";
    static final String KEY = "items";

    private PlanAlarms() { }

    private static int code(long id) { return (int) (id % 1_000_000_000L); }

    static PendingIntent intent(Context ctx, long id, String title, String body, int flags) {
        return intent(ctx, id, title, body, "plans", flags);
    }

    static PendingIntent intent(Context ctx, long id, String title, String body, String route, int flags) {
        Intent i = new Intent(ctx, PlanReceiver.class);
        i.setAction("tj.darakhti.daromad.PLAN_" + id);
        i.putExtra("route", route);
        i.putExtra("id", id);
        i.putExtra("title", title);
        i.putExtra("body", body);
        return PendingIntent.getBroadcast(ctx, code(id), i, flags | PendingIntent.FLAG_IMMUTABLE);
    }

    /** Рӯйхати нав ҷои қаблиро мегирад: огоҳиномаҳои пештара бекор, нав насб мешаванд. */
    static void apply(Context ctx, JSONArray items) {
        SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        try {
            JSONArray old = new JSONArray(sp.getString(KEY, "[]"));
            for (int k = 0; k < old.length(); k++) {
                JSONObject o = old.getJSONObject(k);
                PendingIntent pi = intent(ctx, o.getLong("id"), "", "", PendingIntent.FLAG_NO_CREATE);
                if (pi != null) { am.cancel(pi); pi.cancel(); }
            }
        } catch (Exception ignored) { /* рӯйхати хоро */ }
        sp.edit().putString(KEY, items.toString()).apply();
        schedule(ctx, items);
    }

    /** Огоҳиномаҳои оянда (баъд аз reboot ё навсозӣ). */
    static void schedule(Context ctx, JSONArray items) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        long now = System.currentTimeMillis();
        boolean exact = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms();
        for (int k = 0; k < items.length(); k++) {
            try {
                JSONObject o = items.getJSONObject(k);
                long at = o.getLong("at");
                if (at <= now) continue;
                PendingIntent pi = intent(ctx, o.getLong("id"), o.optString("title"), o.optString("body"), PendingIntent.FLAG_UPDATE_CURRENT);
                if (exact) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
                else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
            } catch (Exception ignored) { /* як сатр нодуруст */ }
        }
    }

    /** Як огоҳинома (барои вақти кор). */
    static void scheduleOne(Context ctx, long id, String title, String body, String route, long at) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        PendingIntent pi = intent(ctx, id, title, body, route, PendingIntent.FLAG_UPDATE_CURRENT);
        boolean exact = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms();
        if (exact) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
    }

    static void cancelOne(Context ctx, long id) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        PendingIntent pi = intent(ctx, id, "", "", "", PendingIntent.FLAG_NO_CREATE);
        if (pi != null) { am.cancel(pi); pi.cancel(); }
    }

    static void restore(Context ctx) {
        try {
            JSONArray items = new JSONArray(ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, "[]"));
            schedule(ctx, items);
        } catch (Exception ignored) { /* ҳеҷ чиз */ }
    }
}
