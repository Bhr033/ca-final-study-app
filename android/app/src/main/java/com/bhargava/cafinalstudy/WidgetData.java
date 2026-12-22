package com.bhargava.cafinalstudy;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.app.PendingIntent;
import android.os.Bundle;

import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;

/** Study numbers pushed from the web app, plus helpers shared by the widgets. */
final class WidgetData {
    static final String PREFS = "ca_widget";
    static final String KEY = "summary";

    boolean has = false;
    String examDate = "";
    String lectureDate = "";
    String todayDate = "";
    int streak, readiness, chaptersDone, chaptersTotal, tasksDone, tasksTotal;
    double hoursTotal, todayHours;

    static WidgetData load(Context ctx) {
        WidgetData d = new WidgetData();
        try {
            String json = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, null);
            if (json == null) return d;
            JSONObject o = new JSONObject(json);
            d.examDate = o.optString("examDate", "");
            d.lectureDate = o.optString("lectureDate", "");
            d.todayDate = o.optString("todayDate", "");
            d.streak = o.optInt("streak", 0);
            d.readiness = o.optInt("readiness", 0);
            d.chaptersDone = o.optInt("chaptersDone", 0);
            d.chaptersTotal = o.optInt("chaptersTotal", 0);
            d.tasksDone = o.optInt("tasksDone", 0);
            d.tasksTotal = o.optInt("tasksTotal", 0);
            d.hoursTotal = o.optDouble("hoursTotal", 0);
            d.todayHours = o.optDouble("todayHours", 0);
            d.has = true;
        } catch (Exception ignored) {
            // Bad or missing data: the widget just shows "open the app".
        }
        return d;
    }

    static String todayString() {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
    }

    /** Whole days from today to an ISO date (yyyy-MM-dd); null if unparseable. */
    static Integer daysUntil(String iso) {
        try {
            Date target = new SimpleDateFormat("yyyy-MM-dd", Locale.US).parse(iso);
            Calendar c = Calendar.getInstance();
            c.set(Calendar.HOUR_OF_DAY, 0);
            c.set(Calendar.MINUTE, 0);
            c.set(Calendar.SECOND, 0);
            c.set(Calendar.MILLISECOND, 0);
            long diff = target.getTime() - c.getTimeInMillis();
            return (int) Math.round(diff / 86400000.0);
        } catch (Exception e) {
            return null;
        }
    }

    static String prettyDate(String iso) {
        try {
            Date d = new SimpleDateFormat("yyyy-MM-dd", Locale.US).parse(iso);
            return new SimpleDateFormat("EEE, d MMM yyyy", Locale.getDefault()).format(d);
        } catch (Exception e) {
            return "";
        }
    }

    static String hours(double h) {
        if (h <= 0) return "0h";
        if (h == Math.floor(h)) return ((int) h) + "h";
        return String.format(Locale.US, "%.1fh", h);
    }

    /** How much to show, from the widget's current size (dp). */
    static boolean showStats(AppWidgetManager m, int id) {
        Bundle o = m.getAppWidgetOptions(id);
        int w = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0);
        int h = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 0);
        return (w >= 180 && h >= 100) || h >= 170;
    }

    static boolean showBar(AppWidgetManager m, int id) {
        Bundle o = m.getAppWidgetOptions(id);
        int w = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0);
        int h = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 0);
        return h >= 170 && w >= 180;
    }

    static PendingIntent openAppIntent(Context ctx) {
        Intent launch = ctx.getPackageManager().getLaunchIntentForPackage(ctx.getPackageName());
        if (launch == null) launch = new Intent();
        return PendingIntent.getActivity(ctx, 0, launch, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    static void refreshAll(Context ctx) {
        AppWidgetManager m = AppWidgetManager.getInstance(ctx);
        for (int id : m.getAppWidgetIds(new ComponentName(ctx, CountdownWidgetProvider.class))) {
            CountdownWidgetProvider.render(ctx, m, id);
        }
        for (int id : m.getAppWidgetIds(new ComponentName(ctx, TodayWidgetProvider.class))) {
            TodayWidgetProvider.render(ctx, m, id);
        }
    }
}
