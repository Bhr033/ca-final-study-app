package com.bhargava.cafinalstudy;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.os.Bundle;
import android.view.View;
import android.widget.RemoteViews;

/** Resizable "days to exam" widget. Bigger widget = more details. */
public class CountdownWidgetProvider extends AppWidgetProvider {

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
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_countdown);
        v.setOnClickPendingIntent(R.id.root, WidgetData.openAppIntent(ctx));

        boolean stats = WidgetData.showStats(m, id);
        boolean bar = WidgetData.showBar(m, id);
        v.setViewVisibility(R.id.rowStats, stats ? View.VISIBLE : View.GONE);
        v.setViewVisibility(R.id.barBlock, bar ? View.VISIBLE : View.GONE);

        Integer exam = d.has ? WidgetData.daysUntil(d.examDate) : null;
        if (!d.has || exam == null) {
            v.setTextViewText(R.id.tvBig, "--");
            v.setTextViewText(R.id.tvSub, "Open the app once to sync");
            v.setViewVisibility(R.id.rowStats, View.GONE);
            v.setViewVisibility(R.id.barBlock, View.GONE);
        } else {
            v.setTextViewText(R.id.tvBig, String.valueOf(Math.max(exam, 0)));
            v.setTextViewText(R.id.tvSub, exam < 0 ? "Exam started" : WidgetData.prettyDate(d.examDate));
            Integer lec = WidgetData.daysUntil(d.lectureDate);
            v.setTextViewText(R.id.tvStat1, "Lectures: " + (lec == null ? "-" : Math.max(lec, 0) + "d"));
            v.setTextViewText(R.id.tvStat2, "Streak: " + d.streak + "d");
            v.setTextViewText(R.id.tvReady, "Readiness " + d.readiness + "%  |  Chapters " + d.chaptersDone + "/" + d.chaptersTotal);
            v.setProgressBar(R.id.bar, 100, Math.max(0, Math.min(100, d.readiness)), false);
        }
        m.updateAppWidget(id, v);
    }
}
