package androidx.media.app;

import android.support.v4.media.session.MediaSessionCompat;

public class NotificationCompat {
    public static class MediaStyle extends androidx.core.app.NotificationCompat.Style {
        public MediaStyle() {
        }

        public MediaStyle setMediaSession(MediaSessionCompat.Token token) {
            return this;
        }

        public MediaStyle setShowActionsInCompactView(int... actions) {
            return this;
        }
    }
}
