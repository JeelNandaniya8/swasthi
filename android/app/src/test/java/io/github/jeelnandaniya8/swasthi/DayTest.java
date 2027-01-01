package io.github.jeelnandaniya8.swasthi;

import static org.junit.Assert.*;
import static org.robolectric.Shadows.shadowOf;

import android.app.Activity;
import android.app.job.JobScheduler;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.net.Uri;
import android.speech.RecognizerIntent;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.TextView;

import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;
import org.robolectric.annotation.GraphicsMode;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStreamReader;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.util.ArrayList;
import java.util.List;
import java.util.TimeZone;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = 35)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
public class DayTest {
    private static final String KEY = "WzEsMV0.abcdefghijkl_mnop-qrstuv";
    private static final String CLASS = "{\"kind\":\"class\",\"title\":\"Physics\",\"at\":\"2027-01-01T05:30:00+00:00\"}";
    private static final String TASK = "{\"kind\":\"task\",\"title\":\"ઘર માટે શાક લાવવું\",\"at\":\"2027-01-01T12:00:00.123456+00:00\"}";
    private static final String BILL = "{\"title\":\"Light bill\",\"days\":1}", BA = "{\"name\":\"Ba\",\"birthday\":false}";
    private Context phone;

    @Before
    public void start() {
        TimeZone.setDefault(TimeZone.getTimeZone("Asia/Kolkata"));
        phone = RuntimeEnvironment.getApplication();
    }

    private static long at(String time) throws Exception {
        return Day.moment("2027-01-01T" + time + ":00+05:30");
    }

    private static String told(String language, String items, String bill, String person) {
        return "{\"language\":\"" + language + "\",\"zone\":\"Asia/Kolkata\",\"items\":[" + items + "],\"bill\":" + bill + ",\"person\":" + person + "}";
    }

    private String said(String language, String time) throws Exception {
        Day.Say say = Day.read(phone, at(time)).say(phone, language, at(time));
        return say.when.replace('\u00a0', ' ') + " | " + say.what;
    }

    @Test
    public void theNextThingThenABillThenSomeone() throws Exception {
        Day.keep(phone, told("gu", CLASS + "," + TASK, BILL, BA), at("08:00"));
        assertEquals("gu", Day.language(phone));
        assertEquals("સવારે 11:00 | Physics", said("gu", "09:00"));
        assertEquals("A thing that has just begun is still shown", "11:00 am | Physics", said("en", "11:04"));
        assertEquals("शाम 5:30 | ઘર માટે શાક લાવવું", said("hi", "11:06"));
        assertEquals("કાલે | Light bill", said("gu", "18:00"));
        Day.keep(phone, told("gu", "", "null", BA), at("08:00"));
        assertEquals("આજે એક ફોન? | Ba", said("gu", "18:00"));
        Day.keep(phone, told("gu", "", "null", "null"), at("08:00"));
        assertEquals("શુભ સાંજ | આજે બીજું કંઈ બાકી નથી.", said("gu", "18:00"));
    }

    @Test
    public void yesterdayIsNeverShownAsToday() throws Exception {
        Day.keepKey(phone, KEY);
        Day.keep(phone, told("en", CLASS, "null", "null"), at("08:00") - 86_400_000L);
        assertEquals("Good morning | Say it, and Swasthi keeps it.", said("en", "09:00"));
        assertTrue(Day.unheard(phone, at("09:00")));
        assertFalse("Nights are left in peace", Day.unheard(phone, at("03:00")));
        Day.keep(phone, "not a day", at("08:00"));
        assertEquals("Good morning | Say it, and Swasthi keeps it.", said("en", "09:00"));
    }

    @Test
    public void wordsStayAfterTheHash() {
        Uri page = Doors.give(phone, " દૂધ & 50% # kal ").getData();
        assertEquals("/open", page.getPath());
        assertNull(page.getQuery());
        assertEquals("share=દૂધ & 50% # kal", page.getFragment());
        assertTrue(Doors.give(phone, "a".repeat(9000)).getData().getFragment().length() < 4100);
    }

    @Test
    public void onlyItsOwnDoorIsOpened() {
        OpenActivity open = Robolectric.buildActivity(OpenActivity.class).get();
        assertTrue(open.isTrustedIntentUrl(Uri.parse(Doors.HOME + "/open#share=milk")));
        for (String other : new String[]{"https://example.com/open", "http://saathi-md5w.onrender.com/open", Doors.HOME + "/api/export-data", "https://saathi-md5w.onrender.com.example.com/open"})
            assertFalse(other, open.isTrustedIntentUrl(Uri.parse(other)));
    }

    /** The library switches one of its own screens on while it opens. If the app does not list that screen, a real phone closes the app. */
    @Test
    public void everyScreenTheLibraryNeedsIsListed() throws Exception {
        Robolectric.buildActivity(OpenActivity.class, Doors.open(phone, "share=milk")).create();
        for (String name : new String[]{"ManageDataLauncherActivity", "FocusActivity", "NotificationPermissionRequestActivity"})
            assertNotNull(phone.getPackageManager().getActivityInfo(new ComponentName(phone, "com.google.androidbrowserhelper.trusted." + name), PackageManager.MATCH_DISABLED_COMPONENTS));
    }

    @Test
    public void pickedWordsAreGivenAndEmptyOnesAreNot() {
        Activity give = Robolectric.buildActivity(GiveActivity.class, new Intent().putExtra(Intent.EXTRA_PROCESS_TEXT, "Rs 250 debited")).create().get();
        assertEquals("share=Rs 250 debited", shadowOf(give).getNextStartedActivity().getData().getFragment());
        give = Robolectric.buildActivity(GiveActivity.class, new Intent().putExtra(Intent.EXTRA_PROCESS_TEXT, "  ")).create().get();
        assertNull(shadowOf(give).getNextStartedActivity());
    }

    @Test
    public void thePhoneListensInTheChosenLanguage() throws Exception {
        Day.keep(phone, told("gu", "", "null", "null"), at("08:00"));
        Activity speak = Robolectric.buildActivity(SpeakActivity.class).create().get();
        Intent listen = shadowOf(speak).getNextStartedActivity();
        assertEquals("gu-IN", listen.getStringExtra(RecognizerIntent.EXTRA_LANGUAGE));
        ArrayList<String> heard = new ArrayList<>(List.of("કાલે દૂધ લાવવાનું"));
        shadowOf(speak).receiveResult(listen, Activity.RESULT_OK, new Intent().putStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS, heard));
        assertEquals("share=કાલે દૂધ લાવવાનું", shadowOf(speak).getNextStartedActivity().getData().getFragment());
        assertTrue(speak.isFinishing());
    }

    private void link(String host, String key) {
        Robolectric.buildActivity(LinkActivity.class, new Intent(Intent.ACTION_VIEW, Uri.parse("swasthi://" + host)).putExtra("key", key)).create();
    }

    @Test
    public void theHomeScreenRemembersAndForgets() {
        link("day", "<script>");
        assertNull(Day.key(phone));
        link("day", KEY);
        assertEquals(KEY, Day.key(phone));
        assertEquals(1, phone.getSystemService(JobScheduler.class).getAllPendingJobs().size());
        link("away", null);
        assertNull(Day.key(phone));
    }

    @Test
    public void aClosedKeyIsForgottenAndASleepingServerIsAskedAgain() throws Exception {
        int[] answer = {503};
        List<String> asked = new ArrayList<>();
        ServerSocket server = new ServerSocket(0, 5, InetAddress.getByName("127.0.0.1"));
        Thread answering = new Thread(() -> {
            while (true) {
                try (Socket call = server.accept()) {
                    BufferedReader lines = new BufferedReader(new InputStreamReader(call.getInputStream()));
                    for (String line; !(line = lines.readLine()).isEmpty(); ) if (line.startsWith("Authorization: ")) asked.add(line.substring(15));
                    String body = told("hi", "", "null", "null");
                    call.getOutputStream().write(("HTTP/1.1 " + answer[0] + " OK\r\nContent-Length: " + body.length() + "\r\nConnection: close\r\n\r\n" + body).getBytes("UTF-8"));
                } catch (IOException closed) {
                    return;
                }
            }
        });
        answering.start();
        try {
            String address = "http://127.0.0.1:" + server.getLocalPort() + "/";
            Day.keepKey(phone, KEY);
            assertFalse(DayJob.heard(phone, address, at("08:00")));
            assertEquals("Bearer " + KEY, asked.get(0));
            answer[0] = 200;
            assertTrue(DayJob.heard(phone, address, at("08:00")));
            assertEquals("hi", Day.language(phone));
            assertFalse(Day.unheard(phone, at("09:00")));
            answer[0] = 401;
            assertTrue(DayJob.heard(phone, address, at("08:00")));
            assertNull(Day.key(phone));
        } finally {
            server.close();
        }
    }

    /** Paints the home screen at several hours, sizes and letter sizes, and looks that no word is cut. */
    @Test
    @Config(qualifiers = "xhdpi")
    public void everySizeIsPainted() throws Exception {
        Day.keep(phone, told("gu", CLASS + "," + TASK, BILL, BA), at("05:30"));
        int[][] sizes = {{340, 150}, {340, 110}, {210, 110}, {120, 110}, {360, 260}, {340, 150}};
        String[] hours = {"06:30", "10:30", "14:00", "18:20", "22:30", "12:00"};
        for (int i = 0; i < sizes.length; i++) {
            if (i == 5) RuntimeEnvironment.setFontScale(1.5f);
            int wide = sizes[i][0], high = sizes[i][1];
            View view = DayWidget.view(phone, Day.read(phone, at(hours[i])), at(hours[i]), wide, high).apply(phone, new FrameLayout(phone));
            view.measure(View.MeasureSpec.makeMeasureSpec(wide * 2, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(high * 2, View.MeasureSpec.EXACTLY));
            view.layout(0, 0, wide * 2, high * 2);
            assertEquals("The button is easy to touch", 112, view.findViewById(R.id.speak).getHeight());
            View words = view.findViewById(R.id.words);
            TextView what = view.findViewById(R.id.what);
            if (words.getVisibility() == View.VISIBLE) assertTrue("Cut at " + hours[i], words.getTop() >= 0 && what.getBottom() <= words.getHeight());
            Bitmap seen = Bitmap.createBitmap(wide * 2, high * 2, Bitmap.Config.ARGB_8888);
            view.draw(new Canvas(seen));
            File folder = new File("build/seen");
            assertTrue(folder.isDirectory() || folder.mkdirs());
            try (FileOutputStream out = new FileOutputStream(new File(folder, "day" + i + ".png"))) {
                seen.compress(Bitmap.CompressFormat.PNG, 100, out);
            }
        }
    }
}
