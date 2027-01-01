package io.github.jeelnandaniya8.swasthi;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.os.Bundle;
import android.speech.RecognizerIntent;

import java.util.List;

/** One press, and the phone listens. The phone's own listener does it, so Swasthi needs no microphone permission here. */
public class SpeakActivity extends Activity {
    private static final int HEARD = 1;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        if (saved != null) return;
        String language = Day.language(this);
        Intent listen = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
                .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                .putExtra(RecognizerIntent.EXTRA_LANGUAGE, language + "-IN")
                .putExtra(RecognizerIntent.EXTRA_PROMPT, Day.in(this, language).getString(R.string.say_it));
        try {
            startActivityForResult(listen, HEARD);
        } catch (ActivityNotFoundException nobodyListens) {
            startActivity(Doors.open(this, "write"));
            finish();
        }
    }

    @Override
    protected void onActivityResult(int request, int result, Intent answer) {
        super.onActivityResult(request, result, answer);
        List<String> heard = answer == null ? null : answer.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
        if (result == RESULT_OK && heard != null && !heard.isEmpty() && !heard.get(0).trim().isEmpty())
            startActivity(Doors.give(this, heard.get(0)));
        finish();
    }
}
