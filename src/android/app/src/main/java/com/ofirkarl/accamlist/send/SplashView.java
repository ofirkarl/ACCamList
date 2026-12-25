package com.ofirkarl.accamlist.send;

import android.animation.ValueAnimator;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.PathMeasure;
import android.graphics.Shader;
import android.view.View;
import android.view.animation.PathInterpolator;
import androidx.core.graphics.PathParser;

/** The opening logo with its animation (Ofir 25.12, splash "I" narrowed to the frame and the ticks): a soft swell runs along the
 *  logo's colour frame and the bar under the name left to right, and the three ticks pop in one after another, the first as the crest reaches them. Everything moving is drawn over the logo
 *  without its ticks; from the end on the view draws splash_logo itself, the same picture Chrome's launch screen shows next, so
 *  nothing jumps. With the phone's animations off (animator duration scale 0) it shows the still logo.
 *  Shapes and timings from Design's splash_I.json, in splash_logo's 1000 px coordinates. */
public class SplashView extends View {
    static final float SIZE = 1000f;                 // splash_logo.png is 1000 x 1000, shown at its own pixels (nodpi), smaller only on a narrow screen
    static final long TOTAL_MS = 1100;

    // The frame: two reels, the body and the lens, stroked with the six-colour gradient; the cream body covers the inner half.
    static final String[] FRAME = {
        "M236.328 255.859 a107.422 107.422 0 1 0 214.844 0 a107.422 107.422 0 1 0 -214.844 0 Z",
        "M447.266 255.859 a107.422 107.422 0 1 0 214.844 0 a107.422 107.422 0 1 0 -214.844 0 Z",
        "M234.375 380.859 h398.438 a42.969 42.969 0 0 1 42.969 42.969 v183.594 a42.969 42.969 0 0 1 -42.969 42.969 h-398.438 a42.969 42.969 0 0 1 -42.969 -42.969 v-183.594 a42.969 42.969 0 0 1 42.969 -42.969 Z",
        "M628.906 466.797 h46.875 l132.812 -74.219 v246.094 l-132.812 -74.219 h-46.875 Z" };
    static final float STROKE = 39.062f;
    static final float GRAD_X1 = 171.875f, GRAD_X2 = 828.125f;
    static final int[] BANDS = { 0xFFE5484D, 0xFFF5A524, 0xFF22B45E, 0xFF1E9BE8, 0xFF6D5DF6, 0xFFD946EF };

    // The swell: a raised-cosine band whose centre runs at constant speed from x -250 to 1078.125 over the whole animation.
    static final float BAND_FROM = -250f, BAND_TO = 1078.125f, HALF = 195.31f, EXTRA = 11.72f;
    static final float STEP = 2f;                    // the frame is sampled every 2 px; each piece is stroked at its own width
    // The colour bar under the name (Ofir 25.12: "a wave on the bottom line at the frame wave's tempo"): the same crest at the
    // same x swells it up and down, by the frame's share (+60% of its visible width), so the two read as one wave.
    static final float BAR_X1 = 171.875f, BAR_X2 = 828.125f, BAR_TOP = 853.516f, BAR_BOTTOM = 871.094f;
    static final float BAR_EXTRA = (BAR_BOTTOM - BAR_TOP) * EXTRA / (STROKE / 2f) / 2f;   // each side

    // The ticks: x, y, pivot x, pivot y; each starts at its time and pops for 220 ms.
    static final float[][] TICKS = { { 238, 400, 275.39f, 430.66f }, { 238, 470, 275.39f, 500.98f }, { 238, 540, 275.39f, 571.29f } };
    // The wave goes first, alone; the first tick pops when the crest is level with the ticks (their pivot's x), the others
    // follow 120 ms apart (Ofir 25.12: "the check box starts when the wave is on the same line as them").
    static final float TICK_GAP = 120;
    static final float[] TICK_START = new float[3];
    static { for (int i = 0; i < 3; i++) TICK_START[i] = (TICKS[i][2] - BAND_FROM) / (BAND_TO - BAND_FROM) * TOTAL_MS + i * TICK_GAP; }
    static final float TICK_MS = 220, PEAK = 1.12f, PEAK_AT = 0.7f;

    final Bitmap still, base;
    final Bitmap[] ticks;
    final float[][] pts;                             // per frame shape: x0,y0,x1,y1,... along its outline
    final Path body = new Path();
    final Paint bmp = new Paint(Paint.FILTER_BITMAP_FLAG), swell = new Paint(Paint.ANTI_ALIAS_FLAG), barFill = new Paint(Paint.ANTI_ALIAS_FLAG);
    final Path bar = new Path();
    final PathInterpolator ease = new PathInterpolator(0.3f, 0f, 0.2f, 1f);
    final boolean animate;
    float ms = TOTAL_MS;                             // where the animation is; TOTAL_MS = the still logo

    public SplashView(Context c) {
        super(c);
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inScaled = false;
        still = BitmapFactory.decodeResource(getResources(), R.drawable.splash_logo, o);
        animate = ValueAnimator.areAnimatorsEnabled();
        if (!animate) { base = null; ticks = null; pts = null; return; }
        base = BitmapFactory.decodeResource(getResources(), R.drawable.splash_noticks, o);
        int[] ids = { R.drawable.splash_tick1, R.drawable.splash_tick2, R.drawable.splash_tick3 };
        ticks = new Bitmap[ids.length];
        for (int i = 0; i < ids.length; i++) ticks[i] = BitmapFactory.decodeResource(getResources(), ids[i], o);
        pts = new float[FRAME.length][];
        for (int i = 0; i < FRAME.length; i++) {
            Path p = PathParser.createPathFromPathData(FRAME[i]);
            body.addPath(p);
            PathMeasure m = new PathMeasure(p, true);
            int n = Math.max(2, (int) Math.ceil(m.getLength() / STEP));
            float[] a = new float[(n + 1) * 2], xy = new float[2];
            for (int k = 0; k <= n; k++) { m.getPosTan(m.getLength() * k / n, xy, null); a[2 * k] = xy[0]; a[2 * k + 1] = xy[1]; }
            pts[i] = a;
        }
        int[] cols = new int[BANDS.length * 2];
        float[] stops = new float[BANDS.length * 2];
        for (int i = 0; i < BANDS.length; i++) {      // hard edges: each colour from its band's start to its end
            cols[2 * i] = cols[2 * i + 1] = BANDS[i];
            stops[2 * i] = (float) i / BANDS.length;
            stops[2 * i + 1] = (float) (i + 1) / BANDS.length;
        }
        swell.setShader(new LinearGradient(GRAD_X1, 0, GRAD_X2, 0, cols, stops, Shader.TileMode.CLAMP));
        barFill.setShader(swell.getShader());
        swell.setStyle(Paint.Style.STROKE);
        swell.setStrokeCap(Paint.Cap.ROUND);
        ms = 0;
    }

    /** Starts the animation; false when the phone's animations are off and the still logo shows. */
    public boolean start() {
        if (!animate) return false;
        ValueAnimator a = ValueAnimator.ofFloat(0f, TOTAL_MS);
        a.setDuration(TOTAL_MS);
        a.setInterpolator(null);                     // a linear clock; the ticks have their own easing
        a.addUpdateListener(v -> { ms = (float) v.getAnimatedValue(); invalidate(); });
        a.start();
        return true;
    }

    @Override
    protected void onDraw(Canvas cv) {
        float s = Math.min(1f, Math.min(getWidth(), getHeight()) / SIZE);   // as the ImageView's CENTER_INSIDE did
        cv.save();
        cv.translate((getWidth() - SIZE * s) / 2f, (getHeight() - SIZE * s) / 2f);
        cv.scale(s, s);
        if (!animate || ms >= TOTAL_MS) { cv.drawBitmap(still, 0, 0, bmp); cv.restore(); return; }
        cv.drawBitmap(base, 0, 0, bmp);
        float crest = BAND_FROM + (BAND_TO - BAND_FROM) * ms / TOTAL_MS;   // one crest drives the frame and the bar
        drawSwell(cv, crest);
        drawBar(cv, crest);
        for (int i = 0; i < ticks.length; i++) {
            float k = (ms - TICK_START[i]) / TICK_MS;
            if (k <= 0f) continue;                   // not drawn before its start
            float sc, al;
            if (k >= 1f) { sc = 1f; al = 1f; }
            else if (k < PEAK_AT) { float e = ease.getInterpolation(k / PEAK_AT); sc = PEAK * e; al = e; }
            else { sc = PEAK + (1f - PEAK) * ease.getInterpolation((k - PEAK_AT) / (1f - PEAK_AT)); al = 1f; }
            float[] t = TICKS[i];
            cv.save();
            cv.scale(sc, sc, t[2], t[3]);
            bmp.setAlpha(Math.round(255 * al));
            cv.drawBitmap(ticks[i], t[0], t[1], bmp);
            cv.restore();
        }
        bmp.setAlpha(255);
        cv.restore();
    }

    /** The raised-cosine swell at d px from the crest, 0..1. */
    static float profile(float d) { return d <= -HALF || d >= HALF ? 0f : (1f + (float) Math.cos(Math.PI * d / HALF)) / 2f; }

    /** The bar under the name, taller where the crest is: one filled outline (top edge out, bottom edge back), no seams. */
    void drawBar(Canvas cv, float centre) {
        float x0 = Math.max(BAR_X1, centre - HALF), x1 = Math.min(BAR_X2, centre + HALF);
        if (x1 <= x0) return;
        bar.rewind();
        int n = Math.max(1, (int) Math.ceil((x1 - x0) / STEP));
        for (int k = 0; k <= n; k++) { float x = x0 + (x1 - x0) * k / n, y = BAR_TOP - BAR_EXTRA * profile(x - centre); if (k == 0) bar.moveTo(x, y); else bar.lineTo(x, y); }
        for (int k = n; k >= 0; k--) { float x = x0 + (x1 - x0) * k / n; bar.lineTo(x, BAR_BOTTOM + BAR_EXTRA * profile(x - centre)); }
        bar.close();
        cv.drawPath(bar, barFill);
    }

    /** The frame thicker where the band is, outward only: clipped out of the filled shapes, so the cream body, the ticks and
     *  the lines stay as they are. Each 2 px piece is stroked at the band's width at its x. */
    void drawSwell(Canvas cv, float centre) {
        if (centre + HALF < GRAD_X1 - STROKE || centre - HALF > GRAD_X2 + STROKE) return;   // the band is off the frame
        cv.save();
        cv.clipOutPath(body);
        for (float[] a : pts) {
            for (int k = 0; k + 3 < a.length; k += 2) {
                float x = (a[k] + a[k + 2]) / 2f, d = x - centre;
                if (d <= -HALF || d >= HALF) continue;
                float extra = EXTRA * profile(d);
                if (extra < 0.05f) continue;
                swell.setStrokeWidth(STROKE + 2f * extra);
                cv.drawLine(a[k], a[k + 1], a[k + 2], a[k + 3], swell);
            }
        }
        cv.restore();
    }
}
