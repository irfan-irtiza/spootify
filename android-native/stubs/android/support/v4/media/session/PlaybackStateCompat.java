package android.support.v4.media.session;

public final class PlaybackStateCompat {
    public static final class Builder {
        public Builder() {
        }

        public Builder setActions(long capabilities) {
            return this;
        }

        public Builder setState(int state, long position, float playbackSpeed) {
            return this;
        }

        public Builder addCustomAction(String action, String name, int icon) {
            return this;
        }

        public PlaybackStateCompat build() {
            return null;
        }
    }
}
