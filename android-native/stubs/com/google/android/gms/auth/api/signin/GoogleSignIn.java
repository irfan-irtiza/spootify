package com.google.android.gms.auth.api.signin;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import com.google.android.gms.tasks.Task;

public final class GoogleSignIn {
    public static GoogleSignInClient getClient(Activity activity, GoogleSignInOptions options) {
        return null;
    }

    public static GoogleSignInAccount getLastSignedInAccount(Context context) {
        return null;
    }

    public static Task<GoogleSignInAccount> getSignedInAccountFromIntent(Intent data) {
        return null;
    }
}
