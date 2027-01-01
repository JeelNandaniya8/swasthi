package io.github.jeelnandaniya8.swasthi;

import android.net.Uri;
import android.os.Bundle;

import com.google.androidbrowserhelper.trusted.LauncherActivity;

/** Opens Swasthi full screen in the phone's own browser engine, so the login, microphone and alerts are the ones it already has. */
public class OpenActivity extends LauncherActivity {
    private static final String WRITE = "io.github.jeelnandaniya8.swasthi.WRITE";

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        // The day on the home screen may be different after this visit.
        DayJob.ask(this, DayJob.AFTER_A_VISIT);
    }

    @Override
    protected Uri getLaunchingUrl() {
        return WRITE.equals(getIntent().getAction()) ? Uri.parse(Doors.HOME + "/open#write") : super.getLaunchingUrl();
    }

    /** Only the app's own door. Another app cannot use it to show some other address as if it were Swasthi. */
    @Override
    protected boolean isTrustedIntentUrl(Uri url) {
        return "https".equals(url.getScheme()) && Uri.parse(Doors.HOME).getAuthority().equals(url.getAuthority()) && "/open".equals(url.getPath());
    }
}
