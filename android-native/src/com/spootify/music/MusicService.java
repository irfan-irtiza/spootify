package com.spootify.music;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.Bundle;
import android.os.IBinder;
import android.os.PowerManager;
import android.support.v4.media.MediaMetadataCompat;
import android.support.v4.media.session.MediaSessionCompat;
import android.support.v4.media.session.PlaybackStateCompat;
import android.util.Log;
import androidx.core.app.NotificationCompat;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MusicService extends Service {
    public static final String CHANNEL_ID = "spootify_music_playback";
    public static final int NOTIFICATION_ID = 2026;
    public static final String ACTION_PLAY = "com.spootify.music.action.PLAY";
    public static final String ACTION_PAUSE = "com.spootify.music.action.PAUSE";
    public static final String ACTION_NEXT = "com.spootify.music.action.NEXT";
    public static final String ACTION_PREV = "com.spootify.music.action.PREV";
    public static final String ACTION_START = "com.spootify.music.action.START";
    public static final String ACTION_UPDATE = "com.spootify.music.action.UPDATE";
    public static final String ACTION_STOP = "com.spootify.music.action.STOP";
    public static final String ACTION_TOGGLE_LIKE = "com.spootify.music.action.TOGGLE_LIKE";
    public static final String ACTION_CLOSE = "com.spootify.music.action.CLOSE";

    // Repurposed single-config vector drawables compiled into res/drawable/ without mutating resources.arsc
    private static final int ICON_LIKED = 0x7f07006f;
    private static final int ICON_NOT_LIKED = 0x7f070070;
    private static final int ICON_PREV = 0x7f070071;
    private static final int ICON_PLAY = 0x7f070072;
    private static final int ICON_CLOSE = 0x7f070073;
    private static final int ICON_PAUSE = 0x7f070074;
    private static final int ICON_NEXT = 0x7f070087;

    private static MusicActionListener actionListener;
    private static volatile MusicService runningInstance;

    public interface MusicActionListener {
        void onMusicAction(String action);
    }

    public static void setActionListener(MusicActionListener listener) {
        actionListener = listener;
    }

    public static MusicService getRunningInstance() {
        return runningInstance;
    }

    private String currentTitle = "Spootify";
    private String currentArtist = "Playing Music";
    private String currentAlbum = "Spootify";
    private String currentArtworkUrl = "";
    private Bitmap currentArtworkBitmap = null;
    private long currentDurationMs = 0L;
    private long currentPositionMs = 0L;
    private boolean isPlaying = true;
    private boolean isLiked = false;
    private boolean wasPlayingBeforeFocusLoss = false;
    private long lastPlayRequestTime = 0L;
    private PowerManager.WakeLock wakeLock;
    private WifiManager.WifiLock wifiLock;
    private AudioManager audioManager;
    private AudioFocusRequest audioFocusRequest;
    private MediaSessionCompat mediaSession;
    private final ExecutorService imageExecutor = Executors.newSingleThreadExecutor();

    private final BroadcastReceiver noisyReceiver = new NoisyReceiver(this);

    private static final class NoisyReceiver extends BroadcastReceiver {
        private final MusicService service;

        NoisyReceiver(MusicService service) {
            this.service = service;
        }

        @Override
        public void onReceive(Context context, Intent intent) {
            if ("android.media.AUDIO_BECOMING_NOISY".equals(intent.getAction()) && service.isPlaying) {
                service.isPlaying = false;
                service.abandonAudioFocusInternal();
                service.updateMediaSessionState();
                service.updateNotificationImmediately();
                service.handleAction(ACTION_PAUSE);
            }
        }
    }

    private static final class MediaCallback extends MediaSessionCompat.Callback {
        private final MusicService service;

        MediaCallback(MusicService service) {
            this.service = service;
        }

        @Override
        public void onPlay() {
            service.isPlaying = true;
            service.requestAudioFocusInternal();
            service.updateMediaSessionState();
            service.updateNotificationImmediately();
            service.handleAction(ACTION_PLAY);
        }

        @Override
        public void onPause() {
            service.isPlaying = false;
            service.abandonAudioFocusInternal();
            service.updateMediaSessionState();
            service.updateNotificationImmediately();
            service.handleAction(ACTION_PAUSE);
        }

        @Override
        public void onSkipToNext() {
            service.handleAction(ACTION_NEXT);
        }

        @Override
        public void onSkipToPrevious() {
            service.handleAction(ACTION_PREV);
        }

        @Override
        public void onSeekTo(long pos) {
            service.currentPositionMs = pos;
            service.updateMediaSessionState();
            service.handleAction("seek:" + (pos / 1000L));
        }

        @Override
        public void onStop() {
            service.handleCloseAction();
        }

        @Override
        public void onCustomAction(String action, Bundle extras) {
            if (ACTION_TOGGLE_LIKE.equals(action)) {
                service.handleToggleLikeAction();
            } else if (ACTION_CLOSE.equals(action)) {
                service.handleCloseAction();
            }
        }
    }

    private final AudioManager.OnAudioFocusChangeListener audioFocusChangeListener = focusChange -> {
        Log.i("MusicService", "onAudioFocusChange: " + focusChange);
        long elapsed = System.currentTimeMillis() - lastPlayRequestTime;
        if (elapsed < 2500L) {
            Log.d("MusicService", "Skipping focus event during startup bounce window");
            return;
        }
        switch (focusChange) {
            case -3:
            case -2:
                if (isPlaying) {
                    wasPlayingBeforeFocusLoss = true;
                    isPlaying = false;
                    updateMediaSessionState();
                    updateNotificationImmediately();
                    handleAction(ACTION_PAUSE);
                }
                break;
            case -1:
                wasPlayingBeforeFocusLoss = false;
                if (isPlaying) {
                    isPlaying = false;
                    abandonAudioFocusInternal();
                    updateMediaSessionState();
                    updateNotificationImmediately();
                    handleAction(ACTION_PAUSE);
                }
                break;
            case 1:
                if (wasPlayingBeforeFocusLoss && !isPlaying) {
                    wasPlayingBeforeFocusLoss = false;
                    isPlaying = true;
                    requestAudioFocusInternal();
                    updateMediaSessionState();
                    updateNotificationImmediately();
                    handleAction(ACTION_PLAY);
                }
                break;
            default:
                break;
        }
    };

    @Override
    public void onCreate() {
        super.onCreate();
        runningInstance = this;
        createNotificationChannel();
        try {
            registerReceiver(noisyReceiver, new IntentFilter("android.media.AUDIO_BECOMING_NOISY"));
        } catch (Exception ignored) {
        }
        try {
            PowerManager powerManager = (PowerManager) getSystemService("power");
            if (powerManager != null) {
                wakeLock = powerManager.newWakeLock(1, "Spootify::MusicWakeLock");
                wakeLock.acquire();
            }
        } catch (Exception ignored) {
        }
        try {
            WifiManager wifiManager = (WifiManager) getApplicationContext().getSystemService("wifi");
            if (wifiManager != null) {
                wifiLock = wifiManager.createWifiLock(3, "Spootify::MusicWifiLock");
                wifiLock.acquire();
            }
        } catch (Exception ignored) {
        }
        try {
            audioManager = (AudioManager) getSystemService("audio");
        } catch (Exception ignored) {
        }
        try {
            mediaSession = new MediaSessionCompat(this, "SpootifyMediaSession");
            mediaSession.setFlags(3);
            mediaSession.setCallback(new MediaCallback(this));
            mediaSession.setActive(true);
        } catch (Exception ignored) {
        }
        try {
            startForegroundNotification(buildNotification(currentTitle, currentArtist, isPlaying));
        } catch (Exception ignored) {
        }
    }

    private void startForegroundNotification(Notification notification) {
        if (Build.VERSION.SDK_INT >= 29) {
            startForeground(NOTIFICATION_ID, notification, 2);
        } else {
            startForeground(NOTIFICATION_ID, notification);
        }
    }

    private void loadArtworkAsync(String urlStr) {
        if (urlStr == null || urlStr.isEmpty() || urlStr.equals(currentArtworkUrl)) {
            return;
        }
        currentArtworkUrl = urlStr;
        imageExecutor.execute(() -> {
            try {
                URL url = new URL(urlStr);
                HttpURLConnection conn = (HttpURLConnection) url.openConnection();
                conn.setConnectTimeout(4000);
                conn.setReadTimeout(5000);
                conn.setDoInput(true);
                conn.connect();
                InputStream in = conn.getInputStream();
                Bitmap raw = BitmapFactory.decodeStream(in);
                if (raw != null) {
                    int size = Math.min(Math.min(raw.getWidth(), raw.getHeight()), 512);
                    currentArtworkBitmap = Bitmap.createScaledBitmap(raw, size, size, true);
                    updateMediaSessionMetadata();
                    updateNotificationImmediately();
                }
            } catch (Exception ignored) {
            }
        });
    }

    private void updateMediaSessionMetadata() {
        if (mediaSession == null) {
            return;
        }
        try {
            MediaMetadataCompat.Builder metaBuilder = new MediaMetadataCompat.Builder()
                .putString("android.media.metadata.TITLE", currentTitle)
                .putString("android.media.metadata.ARTIST", currentArtist)
                .putString(
                    "android.media.metadata.ALBUM",
                    currentAlbum != null ? currentAlbum : "Spootify"
                )
                .putLong("android.media.metadata.DURATION", currentDurationMs);
            if (currentArtworkBitmap != null) {
                metaBuilder.putBitmap("android.media.metadata.ALBUM_ART", currentArtworkBitmap);
                metaBuilder.putBitmap("android.media.metadata.ART", currentArtworkBitmap);
            }
            mediaSession.setMetadata(metaBuilder.build());
        } catch (Exception ignored) {
        }
    }

    private void requestAudioFocusInternal() {
        try {
            lastPlayRequestTime = System.currentTimeMillis();
            if (audioManager == null) {
                audioManager = (AudioManager) getSystemService("audio");
            }
            if (audioManager == null) {
                return;
            }
            if (Build.VERSION.SDK_INT >= 26) {
                if (audioFocusRequest == null) {
                    AudioAttributes playbackAttributes = new AudioAttributes.Builder()
                        .setUsage(1)
                        .setContentType(2)
                        .build();
                    audioFocusRequest = new AudioFocusRequest.Builder(1)
                        .setAudioAttributes(playbackAttributes)
                        .setAcceptsDelayedFocusGain(true)
                        .setOnAudioFocusChangeListener(audioFocusChangeListener)
                        .build();
                }
                audioManager.requestAudioFocus(audioFocusRequest);
            } else {
                audioManager.requestAudioFocus(audioFocusChangeListener, 3, 1);
            }
        } catch (Exception e) {
            Log.w("MusicService", "requestAudioFocus notice: " + e.getMessage());
        }
    }

    private void abandonAudioFocusInternal() {
        try {
            if (audioManager != null) {
                if (Build.VERSION.SDK_INT >= 26) {
                    if (audioFocusRequest != null) {
                        audioManager.abandonAudioFocusRequest(audioFocusRequest);
                    }
                } else {
                    audioManager.abandonAudioFocus(audioFocusChangeListener);
                }
            }
        } catch (Exception ignored) {
        }
    }

    private void handleAction(String action) {
        if (actionListener == null) {
            return;
        }
        if (ACTION_PLAY.equals(action)) {
            actionListener.onMusicAction("play");
        } else if (ACTION_PAUSE.equals(action)) {
            actionListener.onMusicAction("pause");
        } else if (ACTION_NEXT.equals(action)) {
            actionListener.onMusicAction("next");
        } else if (ACTION_PREV.equals(action)) {
            actionListener.onMusicAction("prev");
        } else if (ACTION_TOGGLE_LIKE.equals(action)) {
            actionListener.onMusicAction("toggleLike");
        } else if (ACTION_CLOSE.equals(action)) {
            actionListener.onMusicAction("close");
        } else if (action != null && action.startsWith("seek:")) {
            actionListener.onMusicAction(action);
        }
    }

    private void handleToggleLikeAction() {
        isLiked = !isLiked;
        updateMediaSessionState();
        updateNotificationImmediately();
        handleAction(ACTION_TOGGLE_LIKE);
    }

    private void handleCloseAction() {
        isPlaying = false;
        handleAction(ACTION_CLOSE);
        abandonAudioFocusInternal();
        if (mediaSession != null) {
            try {
                mediaSession.setActive(false);
            } catch (Exception ignored) {
            }
        }
        try {
            stopForeground(true);
        } catch (Exception ignored) {
        }
        stopSelf();
    }

    public void applyStateFromPlugin(
        String title,
        String artist,
        String album,
        String thumbnail,
        long durationMs,
        long positionMs,
        boolean playing,
        Boolean likedOpt,
        boolean isStart
    ) {
        if (title != null && !title.isEmpty()) {
            currentTitle = title;
        }
        if (artist != null && !artist.isEmpty()) {
            currentArtist = artist;
        }
        if (album != null && !album.isEmpty()) {
            currentAlbum = album;
        }
        if (durationMs > 0L) {
            currentDurationMs = durationMs;
        }
        if (positionMs >= 0L) {
            currentPositionMs = positionMs;
        }
        isPlaying = playing;
        if (likedOpt != null) {
            isLiked = likedOpt.booleanValue();
        }

        if (mediaSession != null && !mediaSession.isActive()) {
            try {
                mediaSession.setActive(true);
            } catch (Exception ignored) {
            }
        }

        if (isPlaying) {
            if (isStart) {
                requestAudioFocusInternal();
            }
        } else {
            abandonAudioFocusInternal();
        }

        if (thumbnail != null && !thumbnail.isEmpty() && !thumbnail.equals(currentArtworkUrl)) {
            loadArtworkAsync(thumbnail);
        }

        updateMediaSessionMetadata();
        updateMediaSessionState();
        updateNotificationImmediately();
    }

    private void updateNotificationImmediately() {
        Notification notification = buildNotification(currentTitle, currentArtist, isPlaying);
        if (isPlaying) {
            try {
                startForegroundNotification(notification);
                return;
            } catch (Exception ignored) {
            }
        }
        try {
            NotificationManager manager = (NotificationManager) getSystemService("notification");
            if (manager != null) {
                manager.notify(NOTIFICATION_ID, notification);
            }
        } catch (Exception ignored) {
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        try {
            if (wakeLock != null && !wakeLock.isHeld()) {
                wakeLock.acquire();
            }
            if (wifiLock != null && !wifiLock.isHeld()) {
                wifiLock.acquire();
            }
        } catch (Exception ignored) {
        }

        if (intent != null) {
            String action = intent.getAction();
            if (ACTION_START.equals(action) || ACTION_UPDATE.equals(action)) {
                String title = intent.getStringExtra("title");
                String artist = intent.getStringExtra("artist");
                String album = intent.getStringExtra("album");
                String thumbnail = intent.getStringExtra("thumbnail");
                long duration = intent.getLongExtra("duration", 0L);
                long position = intent.getLongExtra("position", 0L);

                if (title != null && !title.isEmpty()) {
                    currentTitle = title;
                }
                if (artist != null && !artist.isEmpty()) {
                    currentArtist = artist;
                }
                if (album != null && !album.isEmpty()) {
                    currentAlbum = album;
                }
                if (duration > 0L) {
                    currentDurationMs = duration;
                }
                if (position >= 0L) {
                    currentPositionMs = position;
                }

                isPlaying = intent.getBooleanExtra("isPlaying", true);
                if (intent.hasExtra("isLiked")) {
                    isLiked = intent.getBooleanExtra("isLiked", false);
                }

                if (mediaSession != null && !mediaSession.isActive()) {
                    try {
                        mediaSession.setActive(true);
                    } catch (Exception ignored) {
                    }
                }

                if (isPlaying) {
                    if (ACTION_START.equals(action)) {
                        requestAudioFocusInternal();
                    }
                } else {
                    abandonAudioFocusInternal();
                }

                if (thumbnail != null && !thumbnail.isEmpty() && !thumbnail.equals(currentArtworkUrl)) {
                    loadArtworkAsync(thumbnail);
                }

                updateMediaSessionMetadata();
                updateMediaSessionState();
                updateNotificationImmediately();
            } else if (ACTION_PLAY.equals(action)) {
                isPlaying = true;
                requestAudioFocusInternal();
                updateMediaSessionState();
                updateNotificationImmediately();
                handleAction(ACTION_PLAY);
            } else if (ACTION_PAUSE.equals(action)) {
                isPlaying = false;
                abandonAudioFocusInternal();
                updateMediaSessionState();
                updateNotificationImmediately();
                handleAction(ACTION_PAUSE);
            } else if (ACTION_NEXT.equals(action) || ACTION_PREV.equals(action)) {
                handleAction(action);
            } else if (ACTION_TOGGLE_LIKE.equals(action)) {
                handleToggleLikeAction();
            } else if (ACTION_CLOSE.equals(action)) {
                handleCloseAction();
            } else if (ACTION_STOP.equals(action)) {
                isPlaying = false;
                abandonAudioFocusInternal();
                if (mediaSession != null) {
                    try {
                        mediaSession.setActive(false);
                    } catch (Exception ignored) {
                    }
                }
                stopForeground(true);
                stopSelf();
            }
        }
        return START_STICKY;
    }

    private void updateMediaSessionState() {
        if (mediaSession == null) {
            return;
        }
        try {
            long actions = 823L;
            int state = isPlaying ? 3 : 2;
            float speed = isPlaying ? 1.0f : 0.0f;
            PlaybackStateCompat.Builder stateBuilder = new PlaybackStateCompat.Builder()
                .setActions(actions)
                .setState(state, currentPositionMs, speed)
                .addCustomAction(
                    ACTION_TOGGLE_LIKE,
                    isLiked ? "Liked" : "Add to Liked Songs",
                    isLiked ? ICON_LIKED : ICON_NOT_LIKED
                )
                .addCustomAction(
                    ACTION_CLOSE,
                    "Close",
                    ICON_CLOSE
                );
            mediaSession.setPlaybackState(stateBuilder.build());
        } catch (Exception ignored) {
        }
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "Spootify Music Playback",
                2
            );
            channel.setDescription("Keeps music playing in background and shows lock screen controls");
            channel.setShowBadge(false);
            channel.setLockscreenVisibility(1);
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.createNotificationChannel(channel);
            }
        }
    }

    private PendingIntent createServiceActionPendingIntent(String action, int requestCode, int pendingFlags) {
        Intent intent = new Intent(this, MusicService.class).setAction(action);
        if (Build.VERSION.SDK_INT >= 26 && ACTION_PLAY.equals(action)) {
            return PendingIntent.getForegroundService(this, requestCode, intent, pendingFlags);
        }
        return PendingIntent.getService(this, requestCode, intent, pendingFlags);
    }

    private Notification buildNotification(String title, String artist, boolean playing) {
        Intent openAppIntent = new Intent(this, MainActivity.class);
        openAppIntent.setFlags(603979776);
        int pendingFlags = 201326592;
        PendingIntent pendingIntent = PendingIntent.getActivity(this, 0, openAppIntent, pendingFlags);

        PendingIntent likePendingIntent = createServiceActionPendingIntent(ACTION_TOGGLE_LIKE, 4, pendingFlags);
        PendingIntent prevPendingIntent = createServiceActionPendingIntent(ACTION_PREV, 1, pendingFlags);
        PendingIntent playPausePendingIntent = createServiceActionPendingIntent(
            playing ? ACTION_PAUSE : ACTION_PLAY,
            2,
            pendingFlags
        );
        PendingIntent nextPendingIntent = createServiceActionPendingIntent(ACTION_NEXT, 3, pendingFlags);
        PendingIntent closePendingIntent = createServiceActionPendingIntent(ACTION_CLOSE, 5, pendingFlags);

        NotificationCompat.Builder builder = new NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_notification)
            .setContentTitle(title != null ? title : "Spootify")
            .setContentText(artist != null ? artist : "Playing Music")
            .setSubText(
                (currentAlbum != null && !currentAlbum.isEmpty()) ? currentAlbum : "Spootify"
            )
            .setContentIntent(pendingIntent)
            .setOngoing(playing)
            .setVisibility(1)
            .setPriority(-1)
            .addAction(
                isLiked ? ICON_LIKED : ICON_NOT_LIKED,
                isLiked ? "Liked" : "Like",
                likePendingIntent
            )
            .addAction(ICON_PREV, "Previous", prevPendingIntent)
            .addAction(
                playing ? ICON_PAUSE : ICON_PLAY,
                playing ? "Pause" : "Play",
                playPausePendingIntent
            )
            .addAction(ICON_NEXT, "Next", nextPendingIntent)
            .addAction(ICON_CLOSE, "Close", closePendingIntent);

        if (currentArtworkBitmap != null) {
            builder.setLargeIcon(currentArtworkBitmap);
        }

        if (mediaSession != null) {
            builder.setStyle(
                new androidx.media.app.NotificationCompat.MediaStyle()
                    .setMediaSession(mediaSession.getSessionToken())
                    .setShowActionsInCompactView(1, 2, 3)
            );
        }

        return builder.build();
    }

    @Override
    public void onDestroy() {
        runningInstance = null;
        super.onDestroy();
        try {
            unregisterReceiver(noisyReceiver);
        } catch (Exception ignored) {
        }
        abandonAudioFocusInternal();
        try {
            imageExecutor.shutdown();
        } catch (Exception ignored) {
        }
        try {
            if (wakeLock != null && wakeLock.isHeld()) {
                wakeLock.release();
            }
            if (wifiLock != null && wifiLock.isHeld()) {
                wifiLock.release();
            }
            if (mediaSession != null) {
                mediaSession.setActive(false);
                mediaSession.release();
            }
        } catch (Exception ignored) {
        }
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
