package tj.darakhti.daromad;

import android.content.Context;
import android.content.SharedPreferences;

/**
 * Огоҳиномаҳои вақти кор дар «Яндекс Про»: вақте ки ҳисоб «дар линия» аст, 2 соат, 1 соат ва 30 дақиқа то маҳкам шудани дастрасӣ
 * (лимит − кори ҷамъшуда) огоҳинома меояд. Ҳангоми «Истироҳат» ё ивази лимит аз нав ҳисоб мешавад.
 */
final class WorkAlarms {
    private static final int[] LEFT_MIN = { 120, 60, 30, 0 };
    private static final long BASE_ID = 900_000_000L;

    private WorkAlarms() { }

    private static double num(String t) {
        try { return Double.parseDouble(t.replace(',', '.')); } catch (Exception e) { return -1; }
    }

    static void schedule(Context ctx) {
        SharedPreferences p = ctx.getSharedPreferences("overlay", Context.MODE_PRIVATE);
        boolean on = "on".equals(p.getString("wk_state", "")) && p.getBoolean("yp_on", false);
        double limitH = num(p.getString("wk_limit_h", "12"));
        long limit = (long) ((limitH > 0 ? limitH : 12) * 3600_000L);
        long worked = p.getLong("wk_worked", 0);
        long since = p.getLong("wk_since", System.currentTimeMillis());
        long now = System.currentTimeMillis();
        for (int left : LEFT_MIN) {
            long id = BASE_ID + left;
            PlanAlarms.cancelOne(ctx, id);
            if (!on) continue;
            long at = since + (limit - left * 60_000L - worked);
            if (at <= now) continue;
            if (left == 0) {
                PlanAlarms.scheduleOne(ctx, id, "⏱ Вақти кор тамом шуд", "Лимит расид: дастрасӣ ба Яндекс Про маҳкам мешавад. Истироҳат оғоз шуд.", "", at);
                continue;
            }
            long doneMin = (limit / 60_000L) - left;
            String body = (left >= 60 ? (left / 60) + " соат" : left + " дақиқа") + " монд: пас аз ин дастрас ба Яндекс Про маҳкам мешавад (" + (doneMin / 60) + (doneMin % 60 > 0 ? ":" + String.format(java.util.Locale.US, "%02d", doneMin % 60) : "") + " соат кор шуд)";
            PlanAlarms.scheduleOne(ctx, id, "⏱ Вақти кор", body, "", at);
        }
    }

    /** Агар вақти кор ба лимит расида бошад (дар линия), ҳисоб худкор ба «Истироҳат» мегузарад ва ҳисоби истироҳат аз ҳамон лаҳза оғоз мешавад. */
    static void normalize(Context ctx) {
        SharedPreferences p = ctx.getSharedPreferences("overlay", Context.MODE_PRIVATE);
        if (!"on".equals(p.getString("wk_state", ""))) return;
        double limitH = num(p.getString("wk_limit_h", "12"));
        long limit = (long) ((limitH > 0 ? limitH : 12) * 3600_000L);
        long worked = p.getLong("wk_worked", 0);
        long since = p.getLong("wk_since", System.currentTimeMillis());
        long now = System.currentTimeMillis();
        if (worked + (now - since) < limit) return;
        long reachedAt = since + (limit - worked);
        p.edit().putString("wk_state", "off").putLong("wk_worked", limit).putLong("wk_since", reachedAt).apply();
        schedule(ctx);
    }
}
