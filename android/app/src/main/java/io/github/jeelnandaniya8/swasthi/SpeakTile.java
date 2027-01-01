package io.github.jeelnandaniya8.swasthi;

import android.annotation.SuppressLint;
import android.os.Build;
import android.service.quicksettings.TileService;

/** Speak, from the panel that opens when a finger is drawn down from the top. */
public class SpeakTile extends TileService {
    @Override
    public void onClick() {
        if (isLocked()) unlockAndRun(this::listen);
        else listen();
    }

    @SuppressLint("StartActivityAndCollapseDeprecated")
    @SuppressWarnings("deprecation")
    private void listen() {
        if (Build.VERSION.SDK_INT >= 34) startActivityAndCollapse(Doors.later(this, 4, Doors.speak(this)));
        else startActivityAndCollapse(Doors.speak(this));
    }
}
