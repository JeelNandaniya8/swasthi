package io.github.jeelnandaniya8.swasthi;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;

/** The few ways into Swasthi from outside its page. */
final class Doors {
    static final String HOME = "https://saathi-md5w.onrender.com";
    private static final int LONGEST = 4000;

    private Doors() {}

    /** Opens the page. The words stay after the # of the address, so they never travel to the server on the way in. */
    static Intent open(Context context, String after) {
        Uri page = Uri.parse(HOME + "/open" + (after == null ? "" : "#" + after));
        return new Intent(Intent.ACTION_VIEW, page, context, OpenActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
    }

    /** Words wait in the box on the Today page until the person presses Save. */
    static Intent give(Context context, CharSequence words) {
        String plain = words.toString().trim();
        return open(context, "share=" + Uri.encode(plain.substring(0, Math.min(plain.length(), LONGEST))));
    }

    static Intent speak(Context context) {
        return new Intent(context, SpeakActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
    }

    static PendingIntent later(Context context, int id, Intent intent) {
        return PendingIntent.getActivity(context, id, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
