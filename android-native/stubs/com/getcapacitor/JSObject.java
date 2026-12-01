package com.getcapacitor;

import org.json.JSONObject;

public class JSObject extends JSONObject {
    public JSObject() {
        super();
    }

    public JSObject put(String key, String value) {
        return this;
    }

    public JSObject put(String key, int value) {
        return this;
    }

    public JSObject put(String key, boolean value) {
        return this;
    }
}
