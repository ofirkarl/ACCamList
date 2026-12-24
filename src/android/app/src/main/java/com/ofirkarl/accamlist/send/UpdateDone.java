package com.ofirkarl.accamlist.send;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import java.io.File;

/** The new version is installed (ACC Boss 25.12): the downloaded file is deleted at once. UpdateActivity.clear() on every start
 *  stays as a backup, for an update installed another way or a phone that didn't send this. */
public class UpdateDone extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        if (i == null || !Intent.ACTION_MY_PACKAGE_REPLACED.equals(i.getAction())) return;
        File[] old = UpdateActivity.dir(c).listFiles();
        if (old != null) for (File f : old) f.delete();
    }
}
