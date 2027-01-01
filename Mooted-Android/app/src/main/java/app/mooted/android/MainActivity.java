package app.mooted.android;

import android.net.Uri;

import com.google.androidbrowserhelper.trusted.LauncherActivity;

/** Opens mooted.app full screen in the phone's browser engine (a Trusted Web Activity). */
public class MainActivity extends LauncherActivity {
    @Override
    protected Uri getLaunchingUrl() {
        Uri link = getIntent().getData();
        return link == null ? super.getLaunchingUrl() : Uri.parse(Links.toMooted(link.toString()));
    }
}
