package io.github.jeelnandaniya8.swasthi;

import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.Shader;

import java.util.Calendar;

/** The same sky as inside Swasthi. The sun is where the hour is, and each waiting thing is a light on its way. */
final class Sky {
    private static final float DAWN = 5, DARK = 23;
    /** Hour, colour overhead, colour in the middle, colour at the horizon. White words stay readable on all of them. */
    private static final int[][] HOURS = {
            {0, 0xff040b14, 0xff081726, 0xff10293a}, {5, 0xff071a27, 0xff12303f, 0xff4b4a55}, {7, 0xff12394c, 0xff2b6070, 0xffb0784f},
            {10, 0xff15506a, 0xff2a7085, 0xff4f8a93}, {16, 0xff134a63, 0xff2b6a7c, 0xff6d8278}, {18, 0xff0e2c40, 0xff3b4f5e, 0xffb86f48},
            {20, 0xff081b2a, 0xff16324a, 0xff3c4058}, {22, 0xff050f1a, 0xff0b1d2d, 0xff14304a}, {24, 0xff040b14, 0xff081726, 0xff10293a}};

    private Sky() {}

    static Bitmap paint(Day day, long now, int wide, int high) {
        float scale = Math.min(2.5f, 900f / Math.max(wide, high));
        int width = Math.round(wide * scale), height = Math.round(high * scale);
        Bitmap sky = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(sky);
        Paint pen = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.DITHER_FLAG);
        float hour = hour(now, day);
        pen.setShader(new LinearGradient(0, 0, 0, height, colours(hour), new float[]{0, .55f, 1}, Shader.TileMode.CLAMP));
        canvas.drawRect(0, 0, width, height, pen);
        pen.setShader(null);

        float night = hour < 5 || hour > 21 ? 1 : hour < 7 ? (7 - hour) / 2 : hour > 19 ? (hour - 19) / 2 : 0;
        for (int i = 1; i < 46 && night > 0; i++) {
            pen.setColor(Color.argb(Math.round(night * (40 + 150 * spread(i * 3.7f))), 220, 235, 244));
            canvas.drawCircle(width * spread(i * 12.9898f), height * .75f * spread(i * 78.233f), scale * (.5f + .7f * spread(i * 37.7f)), pen);
        }

        // The way of the day, from one edge to the other.
        Path way = new Path();
        for (int i = 0; i <= 40; i++) {
            float[] at = on(i / 40f, width, height);
            if (i == 0) way.moveTo(at[0], at[1]);
            else way.lineTo(at[0], at[1]);
        }
        pen.setStyle(Paint.Style.STROKE);
        pen.setStrokeWidth(scale);
        pen.setColor(0x40ffffff);
        canvas.drawPath(way, pen);
        pen.setStyle(Paint.Style.FILL);

        float[] light = on(along(hour), width, height);
        boolean moon = hour < 6 || hour >= 19;
        int glow = moon ? 0xdce8f2 : 0xf6cf7a;
        float far = scale * (moon ? 22 : 38);
        pen.setShader(new RadialGradient(light[0], light[1], far, 0x80000000 | glow, glow, Shader.TileMode.CLAMP));
        canvas.drawCircle(light[0], light[1], far, pen);
        pen.setShader(null);
        for (long at : day.times) {
            boolean past = at < now;
            float[] spot = on(along(hour(at, day)), width, height);
            pen.setColor(past ? 0x66ffffff : 0xffffffff);
            canvas.drawCircle(spot[0], spot[1], scale * (past ? 2 : 3.2f), pen);
        }
        pen.setColor(0xff000000 | (moon ? 0xe9f0f5 : 0xf8d684));
        canvas.drawCircle(light[0], light[1], scale * (moon ? 6 : 9), pen);
        return sky;
    }

    static float hour(long at, Day day) {
        Calendar clock = Day.clock(at, day.zone());
        return clock.get(Calendar.HOUR_OF_DAY) + clock.get(Calendar.MINUTE) / 60f;
    }

    /** How far along the waking day an hour is, from 0 to 1. */
    static float along(float hour) {
        return Math.max(.04f, Math.min(.96f, (hour - DAWN) / (DARK - DAWN)));
    }

    private static float[] on(float along, int width, int height) {
        return new float[]{width * along, height * (.46f - .3f * (float) Math.sin(Math.PI * along))};
    }

    private static int[] colours(float hour) {
        int i = 1;
        while (HOURS[i][0] < hour) i++;
        int[] from = HOURS[i - 1], to = HOURS[i];
        float part = (hour - from[0]) / (to[0] - from[0]);
        return new int[]{blend(from[1], to[1], part), blend(from[2], to[2], part), blend(from[3], to[3], part)};
    }

    private static int blend(int a, int b, float part) {
        return Color.rgb(Math.round(Color.red(a) + (Color.red(b) - Color.red(a)) * part), Math.round(Color.green(a) + (Color.green(b) - Color.green(a)) * part), Math.round(Color.blue(a) + (Color.blue(b) - Color.blue(a)) * part));
    }

    private static float spread(float seed) {
        float value = (float) Math.sin(seed) * 43758.5453f;
        return value - (float) Math.floor(value);
    }
}
