package com.ofirkarl.accamlist.send;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.content.pm.ResolveInfo;
import android.net.Uri;
import android.os.Bundle;
import android.os.Parcelable;
import android.util.Base64;
import android.widget.Toast;
import java.io.File;
import java.io.FileOutputStream;
import java.util.ArrayList;
import java.util.List;

/** Takes the file AC CamList hands over (name, type, message, the file itself in base64) and opens the share menu with it attached. */
public class SendActivity extends Activity {
    static final String AUTHORITY = "com.ofirkarl.accamlist.send.files";

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        try {
            Intent in = getIntent();
            String name = SharedFiles.safeName(in.getStringExtra("name"));
            String mime = in.getStringExtra("mime");
            String data = in.getStringExtra("data");
            if (data == null || data.isEmpty()) throw new IllegalArgumentException("no file");
            if (mime == null || mime.isEmpty()) mime = SharedFiles.typeOf(name);
            byte[] bytes = Base64.decode(data, Base64.DEFAULT);
            File dir = SharedFiles.dir(this);
            File[] old = dir.listFiles();
            if (old != null) for (File f : old) if (System.currentTimeMillis() - f.lastModified() > 86400000L) f.delete();
            File file = new File(dir, name);
            try (FileOutputStream out = new FileOutputStream(file)) { out.write(bytes); }
            Uri uri = Uri.parse("content://" + AUTHORITY + "/" + Uri.encode(name));
            Intent send = new Intent(Intent.ACTION_SEND);
            send.setType(mime);
            send.putExtra(Intent.EXTRA_STREAM, uri);
            String subject = in.getStringExtra("subject"), text = in.getStringExtra("text");
            if (subject != null) send.putExtra(Intent.EXTRA_SUBJECT, subject);
            if (text != null) send.putExtra(Intent.EXTRA_TEXT, text);
            send.setClipData(ClipData.newRawUri(name, uri));
            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            String app = in.getStringExtra("app");  // "whatsapp": straight to WhatsApp, to pick the chat there; "mail": mail apps only
            if ("whatsapp".equals(app)) {
                for (String pkg : new String[] { "com.whatsapp", "com.whatsapp.w4b" }) {
                    send.setPackage(pkg);
                    try { startActivity(send); finish(); return; } catch (ActivityNotFoundException e) { send.setPackage(null); }
                }
            } else if ("mail".equals(app)) {
                // mail apps only: the apps that open mailto:, each offered the file itself. (A selector on the share menu
                // showed "No apps can perform this action" on Samsung, Ofir 18.12.) One mail app opens straight; none: the full menu
                List<Intent> mail = new ArrayList<>();
                List<String> seen = new ArrayList<>();
                for (ResolveInfo r : getPackageManager().queryIntentActivities(new Intent(Intent.ACTION_SENDTO, Uri.parse("mailto:")), 0)) {
                    String pkg = r.activityInfo.packageName;
                    if (seen.contains(pkg)) continue;
                    seen.add(pkg);
                    Intent t = new Intent(send).setPackage(pkg);
                    if (!getPackageManager().queryIntentActivities(t, 0).isEmpty()) mail.add(t);
                }
                if (mail.size() == 1) {
                    try { startActivity(mail.get(0)); finish(); return; } catch (ActivityNotFoundException e) { mail.clear(); }
                }
                if (mail.size() > 1) {
                    Intent chooser = Intent.createChooser(mail.remove(0), name);
                    chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, mail.toArray(new Parcelable[0]));
                    chooser.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    startActivity(chooser);
                    finish();
                    return;
                }
            }
            Intent chooser = Intent.createChooser(send, name);
            chooser.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            startActivity(chooser);
        } catch (Exception e) {
            Toast.makeText(this, getString(R.string.failed), Toast.LENGTH_LONG).show();
        }
        finish();
    }
}
