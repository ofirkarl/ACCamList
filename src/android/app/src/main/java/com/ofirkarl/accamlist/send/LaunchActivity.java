package com.ofirkarl.accamlist.send;

import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.widget.ImageView;
import com.google.androidbrowserhelper.trusted.LauncherActivity;

/** Opening the app: the logo on white for a second and a half, then the site in Chrome. The launch screen Chrome keeps
 *  is the same picture in the same place, so nothing moves; it fades out once the site has drawn (Ofir, 17.12). */
public class LaunchActivity extends LauncherActivity {
    static final long HOLD_MS = 1500;

    @Override
    protected boolean shouldLaunchImmediately() { return false; }

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        UpdateActivity.clear(this);   // an update downloaded before is no longer needed (ACC Boss 22.12: none left behind)
        if (isFinishing()) return;
        ImageView logo = new ImageView(this);
        logo.setImageResource(R.drawable.splash_logo);   // the logo about two and a half times the icon's size (Ofir, 17.12)
        logo.setScaleType(ImageView.ScaleType.CENTER_INSIDE);   // shrinks only on a narrow screen
        logo.setBackgroundColor(getResources().getColor(R.color.splash, getTheme()));   // white, or the dark page when the phone is dark (V6)
        setContentView(logo);
        new Handler(Looper.getMainLooper()).postDelayed(() -> { if (!isFinishing()) launchTwa(); }, HOLD_MS);
    }
}
