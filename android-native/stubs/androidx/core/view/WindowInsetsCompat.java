package androidx.core.view;

import androidx.core.graphics.Insets;

public class WindowInsetsCompat {
    public static final class Type {
        public static int statusBars() {
            return 0;
        }

        public static int displayCutout() {
            return 0;
        }
    }

    public Insets getInsets(int typeMask) {
        return null;
    }
}
