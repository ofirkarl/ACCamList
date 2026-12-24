package com.ofirkarl.accamlist.send;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.view.Gravity;
import android.widget.LinearLayout;
import android.view.ViewGroup;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;
import androidx.core.content.FileProvider;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/** "Update needed" → Update (ACC Boss 22.12): the new version is downloaded into the app's own cache, always under one name, and
 *  Android's installer opens on it. Nothing goes to Downloads, so nothing piles up there; LaunchActivity clears the file later. */
public class UpdateActivity extends Activity {
    static final String DIR = "update", NAME = "AC_CamList.apk";
    // only the app's own releases are downloaded and installed (Android also refuses an update signed with another key)
    static final String ALLOWED = "https://github.com/ofirkarl/ACCamList/releases/";
    static final String DEFAULT_URL = ALLOWED + "latest/download/AC_CamList.apk";

    private File apk;
    private boolean waitingForPermission;
    private TextView say, pct;
    private ProgressBar bar;
    private final Handler main = new Handler(Looper.getMainLooper());

    static File dir(android.content.Context c) { File d = new File(c.getCacheDir(), DIR); d.mkdirs(); return d; }

    /** on every start: the downloaded file is gone once it is no longer needed (not while an install may still be reading it) */
    static void clear(android.content.Context c) {
        File[] old = dir(c).listFiles();
        if (old != null) for (File f : old) if (System.currentTimeMillis() - f.lastModified() > 10 * 60000L) f.delete();
    }

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER);
        int pad = (int) (24 * getResources().getDisplayMetrics().density);
        box.setPadding(pad, pad, pad, pad);
        // the app's own progress (ACC Boss 25.12): a bar that fills with the percent under it, no system download notification;
        // it turns, without a percent, while the server hasn't said the file's size
        bar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        bar.setMax(100);
        bar.setIndeterminate(true);
        box.addView(bar, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        pct = new TextView(this);
        pct.setGravity(Gravity.CENTER);
        box.addView(pct);
        say = new TextView(this);
        say.setText(R.string.update_getting);
        say.setGravity(Gravity.CENTER);
        say.setPadding(0, pad / 2, 0, 0);
        box.addView(say);
        setContentView(box);

        Uri in = getIntent() != null ? getIntent().getData() : null;
        String url = in != null ? in.getQueryParameter("url") : null;
        if (url == null || !url.startsWith(ALLOWED)) url = DEFAULT_URL;
        apk = new File(dir(this), NAME);
        final String from = url;
        new Thread(() -> {
            boolean ok = download(from, apk);
            main.post(() -> { if (ok) install(); else fail(); });
        }).start();
    }

    private int shown = -1;
    private void progress(long got, long total) {
        if (total <= 0) return;
        int p = (int) Math.min(100, got * 100 / total);
        if (p == shown) return;
        shown = p;
        main.post(() -> { bar.setIndeterminate(false); bar.setProgress(p); pct.setText(p + "%"); });
    }

    private boolean download(String from, File to) {
        File part = new File(to.getParentFile(), NAME + ".part");
        try {
            URL u = new URL(from);
            for (int hops = 0; hops < 6; hops++) {   // GitHub sends a release file on to its own storage
                HttpURLConnection c = (HttpURLConnection) u.openConnection();
                c.setInstanceFollowRedirects(false);
                c.setConnectTimeout(20000);
                c.setReadTimeout(60000);
                int code = c.getResponseCode();
                if (code >= 300 && code < 400) {
                    String next = c.getHeaderField("Location");
                    c.disconnect();
                    if (next == null) return false;
                    u = new URL(u, next);
                    if (!"https".equals(u.getProtocol())) return false;
                    continue;
                }
                if (code != 200) { c.disconnect(); return false; }
                long total = c.getContentLengthLong(), got = 0;
                try (InputStream is = c.getInputStream(); FileOutputStream os = new FileOutputStream(part)) {
                    byte[] buf = new byte[65536];
                    for (int n; (n = is.read(buf)) > 0; ) { os.write(buf, 0, n); got += n; progress(got, total); }
                }
                c.disconnect();
                to.delete();
                return part.renameTo(to) && to.length() > 0;
            }
        } catch (Exception e) {
            part.delete();
        }
        return false;
    }

    private void install() {
        if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
            // the first time only: Android asks to let AC CamList install its own updates
            waitingForPermission = true;
            say.setText(R.string.update_allow);
            try {
                startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName())));
                return;
            } catch (Exception e) { /* opens the installer anyway; Android asks there */ }
        }
        Uri uri = FileProvider.getUriForFile(this, getPackageName() + ".splash", apk);
        Intent i = new Intent(Intent.ACTION_VIEW).setDataAndType(uri, "application/vnd.android.package-archive")
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        try { startActivity(i); } catch (Exception e) { fail(); return; }
        finish();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (waitingForPermission && Build.VERSION.SDK_INT >= 26) {
            waitingForPermission = false;
            if (getPackageManager().canRequestPackageInstalls()) install();
            else { Toast.makeText(this, R.string.update_not_allowed, Toast.LENGTH_LONG).show(); finish(); }
        }
    }

    private void fail() {
        apk.delete();
        Toast.makeText(this, R.string.update_failed, Toast.LENGTH_LONG).show();
        finish();
    }
}
