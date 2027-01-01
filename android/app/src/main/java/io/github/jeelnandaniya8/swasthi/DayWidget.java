package io.github.jeelnandaniya8.swasthi;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.widget.RemoteViews;

/** Your day on the home screen: one sky, the next thing, and a button to speak. */
public class DayWidget extends AppWidgetProvider {
    private static final String TURN = "io.github.jeelnandaniya8.swasthi.TURN";
    private static final int ROOM_FOR_WORDS = 200, ROOM_FOR_BOTH = 270;

    @Override
    public void onReceive(Context context, Intent intent) {
        if (TURN.equals(intent.getAction())) paint(context);
        else super.onReceive(context, intent);
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager home, int[] ids) {
        paint(context);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context context, AppWidgetManager home, int id, Bundle options) {
        paint(context);
    }

    @Override
    public void onDisabled(Context context) {
        context.getSystemService(AlarmManager.class).cancel(turn(context));
    }

    private static PendingIntent turn(Context context) {
        return PendingIntent.getBroadcast(context, 0, new Intent(context, DayWidget.class).setAction(TURN), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void paint(Context context) {
        AppWidgetManager home = AppWidgetManager.getInstance(context);
        int[] ids = home.getAppWidgetIds(new ComponentName(context, DayWidget.class));
        if (ids.length == 0) return;
        long now = System.currentTimeMillis();
        Day day = Day.read(context, now);
        for (int id : ids) {
            Bundle size = home.getAppWidgetOptions(id);
            home.updateAppWidget(id, view(context, day, now, size.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH, 320), size.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 150)));
        }
        // Not a waking alarm: a sleeping phone turns the sky when it is next looked at.
        context.getSystemService(AlarmManager.class).set(AlarmManager.RTC, day.changes(now), turn(context));
        if (Day.unheard(context, now) && !DayJob.waiting(context)) DayJob.ask(context, 0);
    }

    static RemoteViews view(Context context, Day day, long now, int width, int height) {
        width = Math.max(110, width);
        height = Math.max(80, height);
        String language = Day.language(context);
        Context words = Day.in(context, language);
        Day.Say say = day.say(context, language, now);
        RemoteViews view = new RemoteViews(context.getPackageName(), R.layout.day);
        view.setImageViewBitmap(R.id.sky, Sky.paint(day, now, width, height));
        view.setTextViewText(R.id.when, say.when);
        view.setTextViewText(R.id.what, say.what);
        view.setViewVisibility(R.id.words, width < ROOM_FOR_WORDS ? View.GONE : View.VISIBLE);
        view.setInt(R.id.row, "setGravity", width < ROOM_FOR_WORDS ? Gravity.CENTER_HORIZONTAL | Gravity.BOTTOM : Gravity.BOTTOM);
        view.setViewVisibility(R.id.write, width < ROOM_FOR_BOTH ? View.GONE : View.VISIBLE);
        view.setContentDescription(R.id.speak, words.getString(R.string.speak));
        view.setContentDescription(R.id.write, words.getString(R.string.write));
        view.setOnClickPendingIntent(android.R.id.background, Doors.later(context, 1, Doors.open(context, null)));
        view.setOnClickPendingIntent(R.id.write, Doors.later(context, 2, Doors.open(context, "write")));
        view.setOnClickPendingIntent(R.id.speak, Doors.later(context, 3, Doors.speak(context)));
        return view;
    }
}
