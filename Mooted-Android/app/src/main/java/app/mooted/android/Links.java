package app.mooted.android;

import java.net.URI;
import java.util.regex.Pattern;

/** Turns mooted:// and https://mooted.app links into a page of the app. Anything else opens the home screen. */
final class Links {
    static final String ORIGIN = "https://mooted.app";
    static final String HOME = ORIGIN + "/channels/@me";
    // The same paths the Windows and Linux apps accept.
    private static final Pattern ALLOWED = Pattern.compile(
            "/invite/[A-Za-z0-9_-]{1,100}|/gift/[A-Za-z0-9_-]{1,64}|/channels/[A-Za-z0-9@_-]{1,64}(?:/[A-Za-z0-9_-]{1,64}){0,2}");

    private Links() {}

    static String toMooted(String link) {
        try {
            URI uri = new URI(link);
            String host = uri.getRawAuthority() == null ? "" : uri.getRawAuthority();
            String path = uri.getRawPath() == null ? "" : uri.getRawPath();
            if ("mooted".equalsIgnoreCase(uri.getScheme())) path = "/" + host + path;
            else if (!"https".equalsIgnoreCase(uri.getScheme()) || !"mooted.app".equalsIgnoreCase(host)) return HOME;
            path = path.replaceAll("/+$", "");
            return ALLOWED.matcher(path).matches() ? ORIGIN + path : HOME;
        } catch (Exception badLink) {
            return HOME;
        }
    }
}
