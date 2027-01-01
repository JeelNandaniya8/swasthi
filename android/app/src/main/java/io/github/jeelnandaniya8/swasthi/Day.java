package io.github.jeelnandaniya8.swasthi;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.res.Configuration;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.text.ParseException;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;
import java.util.Locale;
import java.util.TimeZone;

/** Today, as it was when the phone last asked. It stays on this phone, out of every backup, until the person takes it away. */
final class Day {
    /** What the home screen says: a small line, and a large one. */
    static final class Say {
        final String when, what;

        Say(String when, String what) {
            this.when = when;
            this.what = what;
        }
    }

    private static final long JUST_BEGUN = 5 * 60_000L;
    final List<Long> times = new ArrayList<>();
    private final List<String> titles = new ArrayList<>();
    private JSONObject bill, person;
    private TimeZone zone = TimeZone.getDefault();
    private boolean fresh;

    private static SharedPreferences kept(Context context) {
        return context.getSharedPreferences("day", Context.MODE_PRIVATE);
    }

    static void keepKey(Context context, String key) {
        kept(context).edit().putString("key", key).apply();
    }

    static String key(Context context) {
        return kept(context).getString("key", null);
    }

    static void keep(Context context, String told, long now) {
        kept(context).edit().putString("told", told).putLong("at", now).apply();
    }

    static void forget(Context context) {
        kept(context).edit().clear().apply();
    }

    /** True when the phone holds a key and has not heard about this day yet. Nights are left in peace. */
    static boolean unheard(Context context, long now) {
        Day day = read(context, now);
        Calendar clock = Calendar.getInstance(day.zone);
        clock.setTimeInMillis(now);
        return key(context) != null && !day.fresh && clock.get(Calendar.HOUR_OF_DAY) >= 5;
    }

    static Day read(Context context, long now) {
        Day day = new Day();
        try {
            JSONObject told = new JSONObject(kept(context).getString("told", "{}"));
            if (told.has("zone")) day.zone = TimeZone.getTimeZone(told.getString("zone"));
            day.fresh = told.has("items") && date(now, day.zone).equals(date(kept(context).getLong("at", 0), day.zone));
            if (!day.fresh) return day;
            JSONArray items = told.getJSONArray("items");
            for (int i = 0; i < items.length(); i++) {
                JSONObject item = items.getJSONObject(i);
                day.times.add(moment(item.getString("at")));
                day.titles.add(item.getString("title"));
            }
            day.bill = told.optJSONObject("bill");
            day.person = told.optJSONObject("person");
        } catch (JSONException | ParseException unreadable) {
            return new Day();
        }
        return day;
    }

    private static String date(long at, TimeZone zone) {
        SimpleDateFormat form = new SimpleDateFormat("yyyy-MM-dd", Locale.ROOT);
        form.setTimeZone(zone);
        return form.format(at);
    }

    /** "2027-01-01T12:00:00+00:00", with or without parts of a second. */
    static long moment(String at) throws ParseException {
        SimpleDateFormat form = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ssXXX", Locale.ROOT);
        return form.parse(at.replaceFirst("\\.\\d+", "")).getTime();
    }

    /** One thing only: the next hour that is waiting, then a bill that is near, then someone to call. */
    Say say(Context context, String language, long now) {
        Context words = in(context, language);
        for (int i = 0; i < times.size(); i++)
            if (times.get(i) + JUST_BEGUN > now) return new Say(hour(times.get(i), zone, language), titles.get(i));
        if (bill != null) {
            int days = bill.optInt("days");
            int when = days < 0 ? R.string.late : days == 0 ? R.string.today : days == 1 ? R.string.tomorrow : R.string.in_two_days;
            return new Say(words.getString(when), bill.optString("title"));
        }
        if (person != null) return new Say(words.getString(person.optBoolean("birthday") ? R.string.birthday : R.string.call), person.optString("name"));
        int hour = clock(now, zone).get(Calendar.HOUR_OF_DAY);
        int greeting = hour < 5 || hour >= 22 ? R.string.night : hour < 12 ? R.string.morning : hour < 17 ? R.string.afternoon : R.string.evening;
        return new Say(words.getString(greeting), words.getString(fresh ? R.string.quiet : R.string.say_it));
    }

    /** When the home screen will next have something else to say, or the sun will have moved. */
    long changes(long now) {
        Calendar hour = clock(now, zone);
        hour.set(Calendar.MINUTE, 0);
        hour.set(Calendar.SECOND, 0);
        hour.add(Calendar.HOUR_OF_DAY, 1);
        long next = hour.getTimeInMillis();
        for (long at : times) if (at + JUST_BEGUN > now) next = Math.min(next, at + JUST_BEGUN);
        return next;
    }

    TimeZone zone() {
        return zone;
    }

    static Calendar clock(long at, TimeZone zone) {
        Calendar clock = Calendar.getInstance(zone);
        clock.setTimeInMillis(at);
        return clock;
    }

    /** "5:30 pm", and "સાંજે 5:30" the way people say it. */
    static String hour(long at, TimeZone zone, String language) {
        Calendar clock = clock(at, zone);
        int hour = clock.get(Calendar.HOUR_OF_DAY);
        String time = String.format(Locale.ROOT, "%d:%02d", hour % 12 == 0 ? 12 : hour % 12, clock.get(Calendar.MINUTE));
        int part = hour < 4 || hour >= 20 ? 3 : hour < 12 ? 0 : hour < 16 ? 1 : 2;
        if (language.equals("gu")) return new String[]{"સવારે", "બપોરે", "સાંજે", "રાત્રે"}[part] + "\u00a0" + time;
        if (language.equals("hi")) return new String[]{"सुबह", "दोपहर", "शाम", "रात"}[part] + "\u00a0" + time;
        return time + "\u00a0" + (hour < 12 ? "am" : "pm");
    }

    /** The language chosen in Swasthi, or the phone's own before that is known. */
    static String language(Context context) {
        String chosen = Locale.getDefault().getLanguage();
        try {
            chosen = new JSONObject(kept(context).getString("told", "{}")).optString("language", chosen);
        } catch (JSONException unreadable) {
            // The phone's own language is good enough.
        }
        return chosen.equals("gu") || chosen.equals("hi") ? chosen : "en";
    }

    static Context in(Context context, String language) {
        Configuration speaking = new Configuration(context.getResources().getConfiguration());
        speaking.setLocale(new Locale(language));
        return context.createConfigurationContext(speaking);
    }
}
