package android.support.v4.media.session;

import android.content.Context;
import android.os.Bundle;
import android.support.v4.media.MediaMetadataCompat;

public class MediaSessionCompat {
    public MediaSessionCompat(Context context, String tag) {
    }

    public void setFlags(int flags) {
    }

    public void setCallback(Callback callback) {
    }

    public void setActive(boolean active) {
    }

    public boolean isActive() {
        return false;
    }

    public void setMetadata(MediaMetadataCompat metadata) {
    }

    public void setPlaybackState(PlaybackStateCompat state) {
    }

    public Token getSessionToken() {
        return null;
    }

    public void release() {
    }

    public static final class Token {
    }

    public static abstract class Callback {
        public void onPlay() {
        }

        public void onPause() {
        }

        public void onSkipToNext() {
        }

        public void onSkipToPrevious() {
        }

        public void onSeekTo(long pos) {
        }

        public void onStop() {
        }

        public void onCustomAction(String action, Bundle extras) {
        }
    }
}
