package com.bhargava.cafinalstudy;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.os.Bundle;
import android.view.View;
import android.widget.RemoteViews;

/** Resizable "studied today" widget. Bigger widget = more details. */
public class TodayWidgetProvider extends AppWidgetProvider {

    @Override
    public void onUpdate(Context ctx, AppWidgetManager m, int[] ids) {
        for (int id : ids) render(ctx, m, id);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context ctx, AppWidgetManager m, int id, Bundle newOptions) {
        render(ctx, m, id);
    }

    static void render(Context ctx, AppWidgetManager m, int id) {
        WidgetData d = WidgetData.load(ctx);
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_today);
        v.setOnClickPendingIntent(R.id.root, WidgetData.openAppIntent(ctx));

        boolean stats = WidgetData.showStats(m, id);
        boolean bar = WidgetData.showBar(m, id);
        v.setViewVisibility(R.id.rowStats, stats ? View.VISIBLE : View.GONE);
        v.setViewVisibility(R.id.barBlock, bar ? View.VISIBLE : View.GONE);

        if (!d.has) {
            v.setTextViewText(R.id.tvBig, "--");
            v.setTextViewText(R.id.tvSub, "Open the app once to sync");
            v.setViewVisibility(R.id.rowStats, View.GONE);
            v.setViewVisibility(R.id.barBlock, View.GONE);
        } else {
            // Numbers for "today" are only valid if the app synced today.
            boolean fresh = WidgetData.todayString().equals(d.todayDate);
            double hrs = fresh ? d.todayHours : 0;
            int done = fresh ? d.tasksDone : 0;
            int total = fresh ? d.tasksTotal : 0;
            v.setTextViewText(R.id.tvBig, WidgetData.hours(hrs));
            v.setTextViewText(R.id.tvSub, hrs > 0 ? "Keep going!" : "Time to start studying");
            v.setTextViewText(R.id.tvStat1, total == 0 ? "No tasks planned" : "Tasks: " + done + "/" + total);
            v.setTextViewText(R.id.tvStat2, "Streak: " + d.streak + "d");
            v.setTextViewText(R.id.tvReady, "All-time " + WidgetData.hours(d.hoursTotal) + " logged");
            v.setProgressBar(R.id.bar, 100, total == 0 ? 0 : (done * 100 / total), false);
        }
        m.updateAppWidget(id, v);
    }
}
