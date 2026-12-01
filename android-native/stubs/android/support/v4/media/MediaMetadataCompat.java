package android.support.v4.media;

import android.graphics.Bitmap;

public final class MediaMetadataCompat {
    public static final class Builder {
        public Builder() {
        }

        public Builder putString(String key, String value) {
            return this;
        }

        public Builder putLong(String key, long value) {
            return this;
        }

        public Builder putBitmap(String key, Bitmap value) {
            return this;
        }

        public MediaMetadataCompat build() {
            return null;
        }
    }
}
