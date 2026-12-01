package com.google.android.gms.auth.api.signin;

public class GoogleSignInOptions {
    public static final GoogleSignInOptions DEFAULT_SIGN_IN = new GoogleSignInOptions();

    public static final class Builder {
        public Builder(GoogleSignInOptions options) {
        }

        public Builder requestIdToken(String serverClientId) {
            return this;
        }

        public Builder requestEmail() {
            return this;
        }

        public Builder requestProfile() {
            return this;
        }

        public GoogleSignInOptions build() {
            return null;
        }
    }
}
