package androidx.core.app;

import android.app.Notification;
import android.app.PendingIntent;
import android.content.Context;
import android.graphics.Bitmap;

public class NotificationCompat {
    public static abstract class Style {
    }

    public static class BigTextStyle extends Style {
        public BigTextStyle() {
        }

        public BigTextStyle bigText(CharSequence cs) {
            return this;
        }
    }

    public static class Builder {
        public Builder(Context context, String channelId) {
        }

        public Builder setSmallIcon(int icon) {
            return this;
        }

        public Builder setContentTitle(CharSequence title) {
            return this;
        }

        public Builder setContentText(CharSequence text) {
            return this;
        }

        public Builder setSubText(CharSequence text) {
            return this;
        }

        public Builder setContentIntent(PendingIntent intent) {
            return this;
        }

        public Builder setOngoing(boolean ongoing) {
            return this;
        }

        public Builder setAutoCancel(boolean autoCancel) {
            return this;
        }

        public Builder setVisibility(int visibility) {
            return this;
        }

        public Builder setPriority(int pri) {
            return this;
        }

        public Builder addAction(int icon, CharSequence title, PendingIntent intent) {
            return this;
        }

        public Builder setLargeIcon(Bitmap icon) {
            return this;
        }

        public Builder setStyle(Style style) {
            return this;
        }

        public Notification build() {
            return null;
        }
    }
}
