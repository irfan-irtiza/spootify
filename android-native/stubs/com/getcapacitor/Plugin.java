package com.getcapacitor;

import android.content.Context;
import android.content.Intent;
import androidx.appcompat.app.AppCompatActivity;

public class Plugin {
    public void load() {
    }

    public Context getContext() {
        return null;
    }

    public AppCompatActivity getActivity() {
        return null;
    }

    public Bridge getBridge() {
        return null;
    }

    protected void notifyListeners(String eventName, JSObject data, boolean retainUntilConsumed) {
    }

    public void startActivityForResult(PluginCall call, Intent intent, String callbackName) {
    }
}
