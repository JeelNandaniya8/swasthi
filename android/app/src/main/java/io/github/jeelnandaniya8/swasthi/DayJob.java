package io.github.jeelnandaniya8.swasthi;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/** Asks for the day once in the morning and once after each visit, and never on a timer, to spare the battery and the server. */
public class DayJob extends JobService {
    static final long AFTER_A_VISIT = 4 * 60_000L;
    private static final int ID = 7, LARGEST = 64 * 1024, PATIENCE = 90_000;
    private volatile Thread asking;

    static void ask(Context context, long delay) {
        if (Day.key(context) == null) return;
        JobInfo.Builder job = new JobInfo.Builder(ID, new ComponentName(context, DayJob.class))
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setMinimumLatency(delay)
                .setBackoffCriteria(10 * 60_000L, JobInfo.BACKOFF_POLICY_EXPONENTIAL);
        context.getSystemService(JobScheduler.class).schedule(job.build());
    }

    static boolean waiting(Context context) {
        for (JobInfo job : context.getSystemService(JobScheduler.class).getAllPendingJobs()) if (job.getId() == ID) return true;
        return false;
    }

    @Override
    public boolean onStartJob(JobParameters job) {
        // A sleeping server may need a minute to wake, so this waits off the main thread.
        asking = new Thread(() -> {
            boolean again = !heard(this, Doors.HOME + "/api/phone/day", System.currentTimeMillis());
            DayWidget.paint(this);
            jobFinished(job, again);
        });
        asking.start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters job) {
        if (asking != null) asking.interrupt();
        return true;
    }

    /** True when there is nothing more to ask: the day came, or the key no longer opens it. */
    static boolean heard(Context context, String address, long now) {
        String key = Day.key(context);
        if (key == null) return true;
        HttpURLConnection line = null;
        try {
            line = (HttpURLConnection) new URL(address).openConnection();
            line.setConnectTimeout(PATIENCE);
            line.setReadTimeout(PATIENCE);
            line.setInstanceFollowRedirects(false);
            line.setRequestProperty("Authorization", "Bearer " + key);
            int answer = line.getResponseCode();
            if (answer == 401) {
                Day.forget(context);
                return true;
            }
            if (answer != 200) return false;
            String told = read(line.getInputStream());
            // The person may have taken it away while the phone was asking.
            if (key.equals(Day.key(context))) Day.keep(context, told, now);
            return true;
        } catch (IOException noAnswer) {
            return false;
        } finally {
            if (line != null) line.disconnect();
        }
    }

    private static String read(InputStream from) throws IOException {
        ByteArrayOutputStream all = new ByteArrayOutputStream();
        byte[] part = new byte[4096];
        for (int size; (size = from.read(part)) > 0; ) {
            all.write(part, 0, size);
            if (all.size() > LARGEST) throw new IOException("Too long");
        }
        return all.toString("UTF-8");
    }
}
