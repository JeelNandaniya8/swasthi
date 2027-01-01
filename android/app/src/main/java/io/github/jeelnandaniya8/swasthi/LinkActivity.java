package io.github.jeelnandaniya8.swasthi;

import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.os.Build;
import android.os.Bundle;
import android.widget.Toast;

/** The person pressed "Show it there" or "Take it away" on the page. */
public class LinkActivity extends Activity {
    private boolean placing;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        String host = getIntent().getData() == null ? null : getIntent().getData().getHost(), key = getIntent().getStringExtra("key");
        if ("day".equals(host) && key != null && key.matches("[\\w.-]{20,400}")) {
            Day.keepKey(this, key);
            DayJob.ask(this, 0);
            placing = true;
            say(R.string.shown);
        } else if ("away".equals(host)) {
            Day.forget(this);
            DayWidget.paint(this);
            say(R.string.taken);
        }
        if (!placing) finish();
    }

    /** Android listens to this only from a screen that is really in front. */
    @Override
    protected void onResume() {
        super.onResume();
        if (placing) getWindow().getDecorView().post(() -> {
            place();
            finish();
        });
    }

    /** Android asks where to put it. The person can say no. */
    private void place() {
        AppWidgetManager home = AppWidgetManager.getInstance(this);
        ComponentName day = new ComponentName(this, DayWidget.class);
        if (Build.VERSION.SDK_INT >= 26 && home.getAppWidgetIds(day).length == 0 && home.isRequestPinAppWidgetSupported()) home.requestPinAppWidget(day, null, null);
    }

    private void say(int words) {
        Toast.makeText(getApplicationContext(), Day.in(this, Day.language(this)).getString(words), Toast.LENGTH_LONG).show();
    }
}
