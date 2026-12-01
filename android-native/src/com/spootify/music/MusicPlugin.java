package com.spootify.music;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.auth.api.signin.GoogleSignIn;
import com.google.android.gms.auth.api.signin.GoogleSignInAccount;
import com.google.android.gms.auth.api.signin.GoogleSignInClient;
import com.google.android.gms.auth.api.signin.GoogleSignInOptions;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.tasks.Task;
import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.RandomAccessFile;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@CapacitorPlugin(name = "NativeMusic")
public class MusicPlugin extends Plugin {
    private static final String WEB_CLIENT_ID =
        "1060855415308-r6v5eimcn3isem9sg18977he037j1bf9.apps.googleusercontent.com";
    private static long actionSeq = 0L;

    @Override
    public void load() {
        super.load();
        MusicService.setActionListener(action -> {
            final int seq = (int) ((++actionSeq) & 0x7fffffffL);
            JSObject ret = new JSObject();
            ret.put("action", action);
            ret.put("seq", seq);
            notifyListeners("remoteAction", ret, true);

            if (getActivity() != null) {
                getActivity().runOnUiThread(() -> {
                    try {
                        if (getBridge() != null && getBridge().getWebView() != null) {
                            getBridge().getWebView().evaluateJavascript(
                                "if (window.__spootifyRemoteAction) { window.__spootifyRemoteAction('" + action + "', " + seq + "); }",
                                null
                            );
                        }
                    } catch (Exception ignored) {
                    }
                });
            }
        });
    }

    private void resolveAccountCall(PluginCall call, GoogleSignInAccount account) {
        JSObject ret = new JSObject();
        ret.put("idToken", account.getIdToken());
        ret.put("email", account.getEmail());
        ret.put("displayName", account.getDisplayName());
        ret.put("photoUrl", account.getPhotoUrl() != null ? account.getPhotoUrl().toString() : null);
        ret.put("id", account.getId());
        call.resolve(ret);
    }

    private void launchBasicGoogleSignIn(PluginCall call) {
        if (call == null) {
            return;
        }
        if (getActivity() == null) {
            call.reject("Activity unavailable for Google Sign-In");
            return;
        }
        getActivity().runOnUiThread(() -> {
            try {
                GoogleSignInOptions basicGso = new GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
                    .requestEmail()
                    .requestProfile()
                    .build();
                GoogleSignInClient basicClient = GoogleSignIn.getClient(getActivity(), basicGso);
                startActivityForResult(call, basicClient.getSignInIntent(), "handleGoogleSignInBasicResult");
            } catch (Exception e) {
                call.reject("Failed to launch Google Sign-In: " + e.getMessage());
            }
        });
    }

    @PluginMethod
    public void signInWithGoogle(PluginCall call) {
        if (getActivity() == null) {
            call.reject("Activity unavailable for Google Sign-In");
            return;
        }
        getActivity().runOnUiThread(() -> {
            try {
                GoogleSignInOptions gso = new GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
                    .requestIdToken(WEB_CLIENT_ID)
                    .requestEmail()
                    .requestProfile()
                    .build();
                GoogleSignInClient client = GoogleSignIn.getClient(getActivity(), gso);
                Intent signInIntent = client.getSignInIntent();
                startActivityForResult(call, signInIntent, "handleGoogleSignInResult");
            } catch (Exception e) {
                launchBasicGoogleSignIn(call);
            }
        });
    }

    @PluginMethod
    public void signOutGoogle(PluginCall call) {
        try {
            GoogleSignInOptions gso = new GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
                .requestIdToken(WEB_CLIENT_ID)
                .requestEmail()
                .requestProfile()
                .build();
            GoogleSignInClient client = GoogleSignIn.getClient(getActivity(), gso);
            client.signOut().addOnCompleteListener(task -> {
                if (call != null) {
                    call.resolve();
                }
            });
        } catch (Exception e) {
            if (call != null) {
                call.resolve();
            }
        }
    }

    @ActivityCallback
    public void handleGoogleSignInResult(PluginCall call, ActivityResult result) {
        if (call == null) {
            return;
        }
        if (result == null || result.getData() == null) {
            GoogleSignInAccount last = getContext() != null
                ? GoogleSignIn.getLastSignedInAccount(getContext())
                : null;
            if (last != null) {
                resolveAccountCall(call, last);
                return;
            }
            call.reject("Sign-in cancelled (code 12501)");
            return;
        }
        try {
            Intent data = result.getData();
            Task<GoogleSignInAccount> task = GoogleSignIn.getSignedInAccountFromIntent(data);
            GoogleSignInAccount account = task.getResult(ApiException.class);
            if (account != null) {
                resolveAccountCall(call, account);
            } else {
                launchBasicGoogleSignIn(call);
            }
        } catch (ApiException e) {
            if (e.getStatusCode() == 12501) {
                call.reject("Sign-in cancelled (code 12501)");
            } else {
                launchBasicGoogleSignIn(call);
            }
        } catch (Exception e) {
            launchBasicGoogleSignIn(call);
        }
    }

    @ActivityCallback
    public void handleGoogleSignInBasicResult(PluginCall call, ActivityResult result) {
        if (call == null) {
            return;
        }
        if (result == null || result.getData() == null) {
            GoogleSignInAccount last = getContext() != null
                ? GoogleSignIn.getLastSignedInAccount(getContext())
                : null;
            if (last != null) {
                resolveAccountCall(call, last);
                return;
            }
            call.reject("Sign-in cancelled (code 12501)");
            return;
        }
        try {
            Intent data = result.getData();
            Task<GoogleSignInAccount> task = GoogleSignIn.getSignedInAccountFromIntent(data);
            GoogleSignInAccount account = task.getResult(ApiException.class);
            if (account != null) {
                resolveAccountCall(call, account);
            } else {
                call.reject("Google Sign-In returned null account");
            }
        } catch (ApiException e) {
            if (e.getStatusCode() == 12501) {
                call.reject("Sign-in cancelled (code 12501)");
                return;
            }
            GoogleSignInAccount last = getContext() != null
                ? GoogleSignIn.getLastSignedInAccount(getContext())
                : null;
            if (last != null) {
                resolveAccountCall(call, last);
                return;
            }
            call.reject("Google Sign-In error (code " + e.getStatusCode() + "): " + e.getMessage());
        } catch (Exception e) {
            call.reject("Google Sign-In failed: " + e.getMessage());
        }
    }

    @PluginMethod
    public void startForeground(PluginCall call) {
        String title = call.getString("title", "Spootify");
        String artist = call.getString("artist", "Playing Music");
        String album = call.getString("album", "Spootify");
        String thumbnail = call.getString("thumbnail", "");
        Boolean isPlaying = call.getBoolean("isPlaying", Boolean.TRUE);
        Boolean isLiked = call.getBoolean("isLiked", null);
        Double durSec = call.getDouble("duration");
        long durationMs = durSec != null ? (long) (durSec.doubleValue() * 1000.0) : 0L;
        Double posSec = call.getDouble("position");
        long positionMs = posSec != null ? (long) (posSec.doubleValue() * 1000.0) : 0L;
        boolean playingBool = isPlaying != null && isPlaying.booleanValue();

        try {
            MusicService running = MusicService.getRunningInstance();
            if (running != null) {
                if (getActivity() != null) {
                    getActivity().runOnUiThread(() ->
                        running.applyStateFromPlugin(
                            title,
                            artist,
                            album,
                            thumbnail,
                            durationMs,
                            positionMs,
                            playingBool,
                            isLiked,
                            true
                        )
                    );
                } else {
                    running.applyStateFromPlugin(
                        title,
                        artist,
                        album,
                        thumbnail,
                        durationMs,
                        positionMs,
                        playingBool,
                        isLiked,
                        true
                    );
                }
                call.resolve();
                return;
            }

            Context ctx = getContext();
            Intent intent = new Intent(ctx, MusicService.class);
            intent.setAction(MusicService.ACTION_START);
            intent.putExtra("title", title);
            intent.putExtra("artist", artist);
            intent.putExtra("album", album);
            intent.putExtra("thumbnail", thumbnail);
            intent.putExtra("duration", durationMs);
            intent.putExtra("position", positionMs);
            intent.putExtra("isPlaying", playingBool);
            if (isLiked != null) {
                intent.putExtra("isLiked", isLiked.booleanValue());
            }
            if (Build.VERSION.SDK_INT >= 26) {
                try {
                    ctx.startForegroundService(intent);
                } catch (Exception fgsEx) {
                    ctx.startService(intent);
                }
            } else {
                ctx.startService(intent);
            }
            call.resolve();
        } catch (Exception e) {
            call.resolve();
        }
    }

    @PluginMethod
    public void updateNotification(PluginCall call) {
        String title = call.getString("title", "Spootify");
        String artist = call.getString("artist", "Playing Music");
        String album = call.getString("album", "Spootify");
        String thumbnail = call.getString("thumbnail", "");
        Boolean isPlaying = call.getBoolean("isPlaying", Boolean.TRUE);
        Boolean isLiked = call.getBoolean("isLiked", null);
        Double durSec = call.getDouble("duration");
        long durationMs = durSec != null ? (long) (durSec.doubleValue() * 1000.0) : 0L;
        Double posSec = call.getDouble("position");
        long positionMs = posSec != null ? (long) (posSec.doubleValue() * 1000.0) : 0L;
        boolean playingBool = isPlaying != null && isPlaying.booleanValue();

        try {
            MusicService running = MusicService.getRunningInstance();
            if (running != null) {
                if (getActivity() != null) {
                    getActivity().runOnUiThread(() ->
                        running.applyStateFromPlugin(
                            title,
                            artist,
                            album,
                            thumbnail,
                            durationMs,
                            positionMs,
                            playingBool,
                            isLiked,
                            false
                        )
                    );
                } else {
                    running.applyStateFromPlugin(
                        title,
                        artist,
                        album,
                        thumbnail,
                        durationMs,
                        positionMs,
                        playingBool,
                        isLiked,
                        false
                    );
                }
                call.resolve();
                return;
            }

            if (!playingBool) {
                call.resolve();
                return;
            }

            Context ctx = getContext();
            Intent intent = new Intent(ctx, MusicService.class);
            intent.setAction(MusicService.ACTION_UPDATE);
            intent.putExtra("title", title);
            intent.putExtra("artist", artist);
            intent.putExtra("album", album);
            intent.putExtra("thumbnail", thumbnail);
            intent.putExtra("duration", durationMs);
            intent.putExtra("position", positionMs);
            intent.putExtra("isPlaying", true);
            if (isLiked != null) {
                intent.putExtra("isLiked", isLiked.booleanValue());
            }
            if (Build.VERSION.SDK_INT >= 26) {
                try {
                    ctx.startForegroundService(intent);
                } catch (Exception fgsEx) {
                    ctx.startService(intent);
                }
            } else {
                ctx.startService(intent);
            }
            call.resolve();
        } catch (Exception e) {
            call.resolve();
        }
    }

    @PluginMethod
    public void showSystemNotification(PluginCall call) {
        String title = call.getString("title", "Spootify");
        String message = call.getString("message", "");
        if (message == null || message.isEmpty()) {
            call.resolve();
            return;
        }
        try {
            Context ctx = getContext();
            NotificationManager nm = (NotificationManager) ctx.getSystemService("notification");
            if (nm != null) {
                if (Build.VERSION.SDK_INT >= 26) {
                    NotificationChannel channel = new NotificationChannel(
                        "spootify_general_alerts",
                        "Spootify Updates",
                        3
                    );
                    channel.setDescription("Spootify music updates and notifications");
                    nm.createNotificationChannel(channel);
                }
                Intent intent = new Intent(ctx, MainActivity.class);
                intent.setFlags(603979776);
                int pendingFlags = 201326592;
                PendingIntent pi = PendingIntent.getActivity(
                    ctx,
                    (int) System.currentTimeMillis(),
                    intent,
                    pendingFlags
                );
                NotificationCompat.Builder builder = new NotificationCompat.Builder(ctx, "spootify_general_alerts")
                    .setSmallIcon(R.drawable.ic_notification)
                    .setContentTitle(title)
                    .setContentText(message)
                    .setStyle(new NotificationCompat.BigTextStyle().bigText(message))
                    .setContentIntent(pi)
                    .setAutoCancel(true)
                    .setPriority(0);
                Notification notification = builder.build();
                nm.notify((int) System.currentTimeMillis(), notification);
            }
            call.resolve();
        } catch (Exception e) {
            call.resolve();
        }
    }

    @PluginMethod
    public void stopForeground(PluginCall call) {
        try {
            Context ctx = getContext();
            Intent intent = new Intent(ctx, MusicService.class);
            intent.setAction(MusicService.ACTION_STOP);
            ctx.startService(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("Failed to stop music service: " + e.getMessage());
        }
    }

    @PluginMethod
    public void checkBackgroundPermission(PluginCall call) {
        JSObject ret = new JSObject();
        PowerManager pm = (PowerManager) getContext().getSystemService("power");
        boolean ignoring = pm != null && pm.isIgnoringBatteryOptimizations(getContext().getPackageName());
        boolean notificationGranted = true;
        if (Build.VERSION.SDK_INT >= 33) {
            notificationGranted = ContextCompat.checkSelfPermission(
                getContext(),
                "android.permission.POST_NOTIFICATIONS"
            ) == 0;
        }
        ret.put("batteryOptimizationIgnored", ignoring);
        ret.put("notificationsGranted", notificationGranted);
        ret.put("allGranted", ignoring && notificationGranted);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestBackgroundPermission(PluginCall call) {
        try {
            PowerManager pm = (PowerManager) getContext().getSystemService("power");
            if (pm != null && !pm.isIgnoringBatteryOptimizations(getContext().getPackageName())) {
                Intent intent = new Intent("android.settings.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS");
                intent.setData(Uri.parse("package:" + getContext().getPackageName()));
                getActivity().startActivity(intent);
            }
            if (call != null) {
                call.resolve();
            }
        } catch (Exception e) {
            try {
                Intent fallback = new Intent("android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS");
                getActivity().startActivity(fallback);
                if (call != null) {
                    call.resolve();
                }
            } catch (Exception ex) {
                if (call != null) {
                    call.reject("Failed to request background battery optimization: " + ex.getMessage());
                }
            }
        }
    }

    @PluginMethod
    public void requestNotificationPermission(PluginCall call) {
        JSObject ret = new JSObject();
        if (Build.VERSION.SDK_INT >= 33) {
            int status = ContextCompat.checkSelfPermission(
                getContext(),
                "android.permission.POST_NOTIFICATIONS"
            );
            if (status == 0) {
                ret.put("granted", true);
                if (call != null) {
                    call.resolve(ret);
                }
            } else {
                getActivity().requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 1001);
                ret.put("granted", false);
                ret.put("requested", true);
                if (call != null) {
                    call.resolve(ret);
                }
            }
        } else {
            ret.put("granted", true);
            if (call != null) {
                call.resolve(ret);
            }
        }
    }

    @PluginMethod
    public void requestAllPermissions(PluginCall call) {
        try {
            if (getActivity() instanceof MainActivity) {
                ((MainActivity) getActivity()).promptAllBackgroundPermissions();
            } else {
                requestNotificationPermission(null);
                requestBackgroundPermission(null);
            }
            if (call != null) {
                call.resolve();
            }
        } catch (Exception e) {
            if (call != null) {
                call.reject("Failed to prompt permissions: " + e.getMessage());
            }
        }
    }

    @PluginMethod
    public void nativeGet(PluginCall call) {
        String urlString = call.getString("url");
        if (urlString == null) {
            call.reject("URL is required");
            return;
        }
        new Thread(() -> {
            try {
                URL url = new URL(urlString);
                HttpURLConnection conn = (HttpURLConnection) url.openConnection();
                conn.setRequestMethod("GET");
                conn.setRequestProperty(
                    "User-Agent",
                    "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36"
                );
                conn.setConnectTimeout(8000);
                conn.setReadTimeout(8000);
                int code = conn.getResponseCode();
                if (code >= 200 && code < 300) {
                    BufferedReader in = new BufferedReader(new InputStreamReader(conn.getInputStream(), "UTF-8"));
                    StringBuilder sb = new StringBuilder();
                    String line;
                    while ((line = in.readLine()) != null) {
                        sb.append(line);
                    }
                    in.close();
                    JSObject ret = new JSObject();
                    ret.put("data", sb.toString());
                    ret.put("status", code);
                    call.resolve(ret);
                } else {
                    call.reject("HTTP Error " + code);
                }
            } catch (Exception e) {
                call.reject(e.getMessage());
            }
        }).start();
    }

    private static final String DOWNLOAD_USER_AGENT =
        "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36";
    private static final String DOWNLOAD_FILE_PREFIX = "spootify_dl_";
    private static final String DOWNLOAD_FILE_SUFFIX = ".bin";
    private static final long MIN_VALID_AUDIO_BYTES = 40000L;
    private static final long GOOGLEVIDEO_CHUNK_BYTES = 524288L;

    private static final class ResolvedUrlInfo {
        final String finalUrl;
        final String contentType;
        final long contentLength;

        ResolvedUrlInfo(String finalUrl, String contentType, long contentLength) {
            this.finalUrl = finalUrl;
            this.contentType = contentType;
            this.contentLength = contentLength;
        }
    }

    private void pruneStaleDownloadFiles(File cacheDir) {
        if (cacheDir == null || !cacheDir.exists()) return;
        long cutoff = System.currentTimeMillis() - (15L * 60L * 1000L);
        File[] files = cacheDir.listFiles();
        if (files == null) return;
        for (File f : files) {
            String name = f.getName();
            if (name.startsWith(DOWNLOAD_FILE_PREFIX) && name.endsWith(DOWNLOAD_FILE_SUFFIX) && f.lastModified() < cutoff) {
                try {
                    f.delete();
                } catch (Exception ignored) {
                }
            }
        }
    }

    private File resolveSafeTempFile(String filePath) {
        if (filePath == null || filePath.isEmpty() || getContext() == null) return null;
        try {
            File cacheDir = getContext().getCacheDir();
            if (cacheDir == null) return null;
            File candidate = new File(filePath);
            String canonicalCache = cacheDir.getCanonicalPath();
            String canonicalFile = candidate.getCanonicalPath();
            String name = candidate.getName();
            if (!canonicalFile.startsWith(canonicalCache + File.separator)) return null;
            if (!name.startsWith(DOWNLOAD_FILE_PREFIX) || !name.endsWith(DOWNLOAD_FILE_SUFFIX)) return null;
            return candidate;
        } catch (Exception ignored) {
            return null;
        }
    }

    private ResolvedUrlInfo resolveFinalUrl(String urlString, boolean probeRange) {
        String currentUrl = urlString;
        String mime = "audio/mp4";
        long totalLen = -1L;
        for (int redirects = 0; redirects < 6; redirects++) {
            HttpURLConnection conn = null;
            try {
                URL url = new URL(currentUrl);
                conn = (HttpURLConnection) url.openConnection();
                conn.setInstanceFollowRedirects(false);
                conn.setRequestMethod("GET");
                conn.setRequestProperty("User-Agent", DOWNLOAD_USER_AGENT);
                conn.setRequestProperty("Accept", "*/*");
                if (probeRange) {
                    conn.setRequestProperty("Range", "bytes=0-0");
                }
                conn.setConnectTimeout(15000);
                conn.setReadTimeout(15000);
                int code = conn.getResponseCode();
                if (code == 301 || code == 302 || code == 303 || code == 307 || code == 308) {
                    String location = conn.getHeaderField("Location");
                    if (location != null && !location.isEmpty()) {
                        if (!location.startsWith("http")) {
                            location = new URL(url, location).toString();
                        }
                        currentUrl = location;
                        continue;
                    }
                }
                String ct = conn.getContentType();
                if (ct != null && !ct.isEmpty()) {
                    mime = ct;
                }
                if (probeRange) {
                    String contentRange = conn.getHeaderField("Content-Range");
                    if (contentRange != null) {
                        Matcher m = Pattern.compile("/(\\d+)").matcher(contentRange);
                        if (m.find()) {
                            totalLen = Long.parseLong(m.group(1));
                        }
                    }
                    if (totalLen <= 0L) {
                        long lenHeader = conn.getContentLengthLong();
                        if (lenHeader > 1L) {
                            totalLen = lenHeader;
                        }
                    }
                } else {
                    totalLen = conn.getContentLengthLong();
                }
                break;
            } catch (Exception ignored) {
                break;
            } finally {
                if (conn != null) {
                    try {
                        conn.disconnect();
                    } catch (Exception ignored) {
                    }
                }
            }
        }
        return new ResolvedUrlInfo(currentUrl, mime, totalLen);
    }

    private long extractClenFromUrl(String url) {
        if (url == null) return -1L;
        Matcher m = Pattern.compile("[?&]clen=(\\d+)").matcher(url);
        if (m.find()) {
            try {
                return Long.parseLong(m.group(1));
            } catch (Exception ignored) {
                return -1L;
            }
        }
        return -1L;
    }

    private boolean downloadChunkedGooglevideo(String finalUrl, long contentLength, File outFile) {
        if (contentLength <= GOOGLEVIDEO_CHUNK_BYTES) return false;
        ExecutorService executor = Executors.newFixedThreadPool(4);
        RandomAccessFile raf = null;
        final Object rafLock = new Object();
        try {
            raf = new RandomAccessFile(outFile, "rw");
            raf.setLength(contentLength);
            final RandomAccessFile targetRaf = raf;
            final String sep = finalUrl.contains("?") ? "&" : "?";

            List<Future<Boolean>> futures = new ArrayList<>();
            for (long start = 0L; start < contentLength; start += GOOGLEVIDEO_CHUNK_BYTES) {
                final long rangeStart = start;
                final long rangeEnd = Math.min(contentLength - 1L, start + GOOGLEVIDEO_CHUNK_BYTES - 1L);
                final int expectedLen = (int) (rangeEnd - rangeStart + 1L);
                futures.add(executor.submit(() -> {
                    String chunkUrl = finalUrl + sep + "range=" + rangeStart + "-" + rangeEnd;
                    for (int attempt = 0; attempt < 3; attempt++) {
                        HttpURLConnection conn = null;
                        try {
                            conn = (HttpURLConnection) new URL(chunkUrl).openConnection();
                            conn.setInstanceFollowRedirects(true);
                            conn.setRequestMethod("GET");
                            conn.setRequestProperty("User-Agent", DOWNLOAD_USER_AGENT);
                            conn.setRequestProperty("Accept", "*/*");
                            conn.setConnectTimeout(15000);
                            conn.setReadTimeout(25000);
                            int code = conn.getResponseCode();
                            if (code < 200 || code >= 300) {
                                continue;
                            }
                            InputStream in = conn.getInputStream();
                            ByteArrayOutputStream baos = new ByteArrayOutputStream(expectedLen);
                            byte[] buf = new byte[16384];
                            int n;
                            while ((n = in.read(buf)) != -1) {
                                baos.write(buf, 0, n);
                            }
                            in.close();
                            byte[] chunkBytes = baos.toByteArray();
                            if (chunkBytes.length != expectedLen) {
                                continue;
                            }
                            synchronized (rafLock) {
                                targetRaf.seek(rangeStart);
                                targetRaf.write(chunkBytes, 0, chunkBytes.length);
                            }
                            return Boolean.TRUE;
                        } catch (Exception ignored) {
                        } finally {
                            if (conn != null) {
                                try {
                                    conn.disconnect();
                                } catch (Exception ignored) {
                                }
                            }
                        }
                    }
                    return Boolean.FALSE;
                }));
            }

            for (Future<Boolean> f : futures) {
                Boolean ok = f.get();
                if (ok == null || !ok.booleanValue()) {
                    return false;
                }
            }
            return outFile.length() >= MIN_VALID_AUDIO_BYTES;
        } catch (Exception ignored) {
            return false;
        } finally {
            if (raf != null) {
                try {
                    raf.close();
                } catch (Exception ignored) {
                }
            }
            executor.shutdownNow();
        }
    }

    private String streamToFile(String urlString, File outFile) throws Exception {
        String currentUrl = urlString;
        HttpURLConnection conn = null;
        for (int redirects = 0; redirects < 6; redirects++) {
            URL url = new URL(currentUrl);
            conn = (HttpURLConnection) url.openConnection();
            conn.setInstanceFollowRedirects(false);
            conn.setRequestMethod("GET");
            conn.setRequestProperty("User-Agent", DOWNLOAD_USER_AGENT);
            conn.setRequestProperty("Accept", "*/*");
            conn.setConnectTimeout(15000);
            conn.setReadTimeout(60000);
            int code = conn.getResponseCode();
            if (code == 301 || code == 302 || code == 303 || code == 307 || code == 308) {
                String location = conn.getHeaderField("Location");
                conn.disconnect();
                conn = null;
                if (location != null && !location.isEmpty()) {
                    if (!location.startsWith("http")) {
                        location = new URL(url, location).toString();
                    }
                    currentUrl = location;
                    continue;
                }
                throw new Exception("Redirect without Location");
            }
            if (code >= 200 && code < 300) {
                break;
            }
            conn.disconnect();
            throw new Exception("HTTP Error " + code);
        }

        if (conn == null) {
            throw new Exception("Failed to connect");
        }

        try {
            String mime = conn.getContentType();
            InputStream in = conn.getInputStream();
            FileOutputStream fos = new FileOutputStream(outFile);
            try {
                byte[] buf = new byte[32768];
                int n;
                while ((n = in.read(buf)) != -1) {
                    fos.write(buf, 0, n);
                }
                fos.flush();
            } finally {
                try {
                    fos.close();
                } catch (Exception ignored) {
                }
                try {
                    in.close();
                } catch (Exception ignored) {
                }
            }
            return mime != null && !mime.isEmpty() ? mime : "audio/mp4";
        } finally {
            conn.disconnect();
        }
    }

    @PluginMethod
    public void nativeDownload(PluginCall call) {
        String urlString = call.getString("url");
        if (urlString == null || urlString.isEmpty()) {
            call.reject("URL is required");
            return;
        }
        new Thread(() -> {
            File cacheDir = getContext() != null ? getContext().getCacheDir() : null;
            if (cacheDir == null) {
                call.reject("Cache directory unavailable");
                return;
            }
            pruneStaleDownloadFiles(cacheDir);
            File outFile = new File(
                cacheDir,
                DOWNLOAD_FILE_PREFIX + UUID.randomUUID().toString().replace("-", "") + DOWNLOAD_FILE_SUFFIX
            );
            try {
                boolean isGooglevideo = urlString.toLowerCase().contains("googlevideo.com");
                String resolvedMime = "audio/mp4";
                boolean downloaded = false;

                if (isGooglevideo) {
                    long clen = extractClenFromUrl(urlString);
                    ResolvedUrlInfo info = resolveFinalUrl(urlString, clen <= 0L);
                    String targetUrl = info.finalUrl != null ? info.finalUrl : urlString;
                    if (info.contentType != null && !info.contentType.isEmpty()) {
                        resolvedMime = info.contentType;
                    }
                    long finalLen = clen > 0L ? clen : info.contentLength;
                    if (finalLen <= 0L) {
                        finalLen = extractClenFromUrl(targetUrl);
                    }
                    if (finalLen > GOOGLEVIDEO_CHUNK_BYTES) {
                        downloaded = downloadChunkedGooglevideo(targetUrl, finalLen, outFile);
                        if (!downloaded && outFile.exists()) {
                            outFile.delete();
                        }
                    }
                }

                if (!downloaded) {
                    resolvedMime = streamToFile(urlString, outFile);
                }

                long size = outFile.length();
                if (size < MIN_VALID_AUDIO_BYTES) {
                    if (outFile.exists()) outFile.delete();
                    call.reject("Downloaded file too small (" + size + " bytes)");
                    return;
                }

                JSObject ret = new JSObject();
                ret.put("filePath", outFile.getAbsolutePath());
                ret.put("size", size);
                ret.put("contentType", resolvedMime != null ? resolvedMime : "audio/mp4");
                call.resolve(ret);
            } catch (Exception e) {
                if (outFile.exists()) {
                    try {
                        outFile.delete();
                    } catch (Exception ignored) {
                    }
                }
                call.reject(e.getMessage() != null ? e.getMessage() : "Download failed");
            }
        }).start();
    }

    @PluginMethod
    public void readDownloadChunk(PluginCall call) {
        String filePath = call.getString("filePath");
        File target = resolveSafeTempFile(filePath);
        if (target == null || !target.exists()) {
            call.reject("Download file not found");
            return;
        }
        Double offsetVal = call.getDouble("offset");
        long offset = offsetVal != null ? offsetVal.longValue() : 0L;
        if (offset < 0L) offset = 0L;
        Double lenVal = call.getDouble("length");
        int reqLen = lenVal != null ? lenVal.intValue() : 1048576;
        int length = Math.max(1024, Math.min(reqLen, 2097152));

        RandomAccessFile raf = null;
        try {
            raf = new RandomAccessFile(target, "r");
            long fileLen = raf.length();
            if (offset >= fileLen) {
                JSObject ret = new JSObject();
                ret.put("base64", "");
                ret.put("bytesRead", 0);
                ret.put("eof", true);
                call.resolve(ret);
                return;
            }
            raf.seek(offset);
            int toRead = (int) Math.min(length, fileLen - offset);
            byte[] buf = new byte[toRead];
            int totalRead = 0;
            while (totalRead < toRead) {
                int n = raf.read(buf, totalRead, toRead - totalRead);
                if (n <= 0) break;
                totalRead += n;
            }
            String base64 = totalRead > 0 ? Base64.encodeToString(buf, 0, totalRead, Base64.NO_WRAP) : "";
            boolean eof = (offset + totalRead) >= fileLen;
            JSObject ret = new JSObject();
            ret.put("base64", base64);
            ret.put("bytesRead", totalRead);
            ret.put("eof", eof);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject(e.getMessage() != null ? e.getMessage() : "Chunk read failed");
        } finally {
            if (raf != null) {
                try {
                    raf.close();
                } catch (Exception ignored) {
                }
            }
        }
    }

    @PluginMethod
    public void deleteDownloadFile(PluginCall call) {
        String filePath = call.getString("filePath");
        File target = resolveSafeTempFile(filePath);
        boolean deleted = false;
        if (target != null && target.exists()) {
            try {
                deleted = target.delete();
            } catch (Exception ignored) {
            }
        }
        JSObject ret = new JSObject();
        ret.put("deleted", deleted);
        call.resolve(ret);
    }
}
