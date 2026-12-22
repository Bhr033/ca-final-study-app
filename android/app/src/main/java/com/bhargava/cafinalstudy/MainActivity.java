package com.bhargava.cafinalstudy;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Adds the "install update" ability used by the in-app Update button.
        registerPlugin(ApkUpdaterPlugin.class);
        // Lets the app send study numbers to the home-screen widgets.
        registerPlugin(WidgetBridgePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
