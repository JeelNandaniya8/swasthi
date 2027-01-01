package io.github.jeelnandaniya8.swasthi;

import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.widget.Toast;

/** The person pressed "Show it there" or "Take it away" on the page. */
public class LinkActivity extends Activity {
    private static final long A_MOMENT = 1500;
    private boolean placing;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        String host = getIntent().getData() == null ? null : getIntent().getData().getHost(), key = getIntent().getStringExtra("key");
        if ("day".equals(host) && key != null && key.matches("[\\w.-]{20,400}")) {
            Day.keepKey(this, key);
            DayJob.ask(this, 0);
            placing = true;
        } else if ("away".equals(host)) {
            Day.forget(this);
            DayWidget.paint(this);
            say(R.string.taken);
        }
        if (!placing) finish();
    }

    /** Android listens to this only from a screen that is really in front, and it needs a moment to put its own question on top. */
    @Override
    public void onWindowFocusChanged(boolean inFront) {
        super.onWindowFocusChanged(inFront);
        if (!placing || !inFront) return;
        placing = false;
        place(3);
    }

    /** Android asks where to put it. The person can say no. A home screen that is still waking is asked again. */
    private void place(int tries) {
        AppWidgetManager home = AppWidgetManager.getInstance(this);
        ComponentName day = new ComponentName(this, DayWidget.class);
        boolean there = home.getAppWidgetIds(day).length > 0;
        boolean asked = there || Build.VERSION.SDK_INT >= 26 && home.isRequestPinAppWidgetSupported() && home.requestPinAppWidget(day, null, null);
        if (there) say(R.string.shown);
        else if (!asked && tries <= 1) say(R.string.by_hand);
        View screen = getWindow().getDecorView();
        if (asked || tries <= 1) screen.postDelayed(this::finish, A_MOMENT);
        else screen.postDelayed(() -> place(tries - 1), A_MOMENT);
    }

    private void say(int words) {
        Toast.makeText(getApplicationContext(), Day.in(this, Day.language(this)).getString(words), Toast.LENGTH_LONG).show();
    }
}
