package io.github.jeelnandaniya8.swasthi;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;

/** Words picked with a finger in another app. Nothing else in that app is seen. */
public class GiveActivity extends Activity {
    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        CharSequence words = getIntent().getCharSequenceExtra(Intent.EXTRA_PROCESS_TEXT);
        if (words != null && !words.toString().trim().isEmpty()) startActivity(Doors.give(this, words));
        finish();
    }
}
