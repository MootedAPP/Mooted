package app.mooted.android;

import static org.junit.Assert.assertEquals;

import org.junit.Test;

public class LinksTest {
    @Test public void opensMootedPages() {
        assertEquals("https://mooted.app/invite/abc_12-X", Links.toMooted("mooted://invite/abc_12-X"));
        assertEquals("https://mooted.app/invite/abc", Links.toMooted("https://mooted.app/invite/abc/?from=x#y"));
        assertEquals("https://mooted.app/gift/CODE", Links.toMooted("https://MOOTED.app/gift/CODE"));
        assertEquals("https://mooted.app/channels/12/34", Links.toMooted("mooted://channels/12/34"));
        assertEquals("https://mooted.app/channels/@me/5", Links.toMooted("https://mooted.app/channels/@me/5"));
    }

    @Test public void sendsEverythingElseHome() {
        for (String link : new String[] {
                "https://evil.example/invite/abc", "https://mooted.app.evil.example/invite/abc", "https://mooted.app@evil.example/invite/abc",
                "https://mooted.app:8443/invite/abc", "http://mooted.app/invite/abc", "javascript:alert(1)", "mooted://", "mooted:invite",
                "mooted://invite/../api/me", "https://mooted.app/api/me", "https://mooted.app/invite/a%2Fb", "not a link", ""})
            assertEquals(link, Links.HOME, Links.toMooted(link));
    }
}
