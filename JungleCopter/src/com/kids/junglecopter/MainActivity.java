package com.kids.junglecopter;

import android.app.Activity;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebSettings;
import android.webkit.WebView;
import java.util.Locale;

public class MainActivity extends Activity {
    private WebView web;
    private TextToSpeech tts;
    private boolean ttsReady;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        tts = new TextToSpeech(this, new TextToSpeech.OnInitListener() {
            @Override
            public void onInit(int status) {
                if (status != TextToSpeech.SUCCESS) return;
                tts.setLanguage(Locale.US);
                tts.setSpeechRate(0.85f);
                tts.setPitch(1.15f);
                ttsReady = true;
            }
        });

        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        s.setTextZoom(100);
        web.addJavascriptInterface(new Bridge(), "Android");
        setContentView(web);
        hidePointer();
        web.loadUrl("file:///android_asset/index.html");
    }

    /* the game draws its own red circle, so hide the TV's arrow (Android 7+) */
    private void hidePointer() {
        try {
            Class<?> icon = Class.forName("android.view.PointerIcon");
            Object none = icon.getMethod("getSystemIcon", android.content.Context.class, int.class).invoke(null, this, 0);
            View.class.getMethod("setPointerIcon", icon).invoke(web, none);
        } catch (Exception ignored) {
            // older Android: the arrow stays visible inside the circle
        }
    }

    private class Bridge {
        @JavascriptInterface
        public void exit() {
            runOnUiThread(new Runnable() {
                @Override public void run() { finishAndRemoveTask(); }
            });
        }

        @JavascriptInterface
        public void speak(String text) {
            if (ttsReady) tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "u");
        }
    }

    /* A wireless mouse is handled here, so that right-click fires instead of acting as Back. */
    private long lastRight;

    private static boolean isMouse(MotionEvent e) {
        return (e.getSource() & InputDevice.SOURCE_MOUSE) == InputDevice.SOURCE_MOUSE;
    }

    private void sendMouse(String type, MotionEvent e, int button) {
        float x = e.getX() / Math.max(1, web.getWidth());
        float y = e.getY() / Math.max(1, web.getHeight());
        web.evaluateJavascript("window.mouse && mouse('" + type + "'," + x + "," + y + "," + button + ")", null);
    }

    private void rightClick() {
        long now = System.currentTimeMillis();
        if (now - lastRight < 250) return;   // the same click can arrive twice
        lastRight = now;
        web.evaluateJavascript("window.key && key('missile')", null);
    }

    private boolean handleMouse(MotionEvent e) {
        int action = e.getActionMasked();
        boolean right = (e.getButtonState() & (MotionEvent.BUTTON_SECONDARY | MotionEvent.BUTTON_TERTIARY)) != 0;
        if (action == MotionEvent.ACTION_DOWN || action == 11 /* BUTTON_PRESS */) {
            if (right) {
                sendMouse("move", e, 2);
                rightClick();
            } else if (action == MotionEvent.ACTION_DOWN) {
                sendMouse("down", e, 0);
            }
        } else if (action == MotionEvent.ACTION_UP || action == MotionEvent.ACTION_CANCEL) {
            sendMouse("up", e, 0);
        } else {
            sendMouse("move", e, 0);
        }
        return true;
    }

    @Override
    public boolean dispatchTouchEvent(MotionEvent e) {
        return isMouse(e) ? handleMouse(e) : super.dispatchTouchEvent(e);
    }

    @Override
    public boolean dispatchGenericMotionEvent(MotionEvent e) {
        return isMouse(e) ? handleMouse(e) : super.dispatchGenericMotionEvent(e);
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        // some TVs turn a right-click into a Back key that comes from the mouse
        if (e.getKeyCode() == KeyEvent.KEYCODE_BACK && (e.getSource() & InputDevice.SOURCE_MOUSE) == InputDevice.SOURCE_MOUSE) {
            if (e.getAction() == KeyEvent.ACTION_DOWN) rightClick();
            return true;
        }
        String k = null;
        switch (e.getKeyCode()) {
            case KeyEvent.KEYCODE_DPAD_LEFT: k = "left"; break;
            case KeyEvent.KEYCODE_DPAD_RIGHT: k = "right"; break;
            case KeyEvent.KEYCODE_DPAD_UP: k = "up"; break;
            case KeyEvent.KEYCODE_DPAD_DOWN: k = "down"; break;
            case KeyEvent.KEYCODE_DPAD_CENTER:
            case KeyEvent.KEYCODE_ENTER:
            case KeyEvent.KEYCODE_NUMPAD_ENTER:
            case KeyEvent.KEYCODE_BUTTON_A: k = "ok"; break;
            case KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE:
            case KeyEvent.KEYCODE_MENU:
            case KeyEvent.KEYCODE_BUTTON_X: k = "missile"; break;
            case KeyEvent.KEYCODE_BACK:
            case KeyEvent.KEYCODE_BUTTON_B:
                if (e.getAction() == KeyEvent.ACTION_UP) goBack();
                return true;
            default:
                return super.dispatchKeyEvent(e);
        }
        // ignore held-down repeats so a small child cannot race through screens
        if (e.getAction() == KeyEvent.ACTION_DOWN && e.getRepeatCount() == 0) {
            web.evaluateJavascript("window.key && key('" + k + "')", null);
        }
        return true;
    }

    private void goBack() {
        web.evaluateJavascript("window.back ? back() : false", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String handled) {
                if (!"true".equals(handled)) finish();
            }
        });
    }

    @Override
    public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        }
    }

    @Override protected void onPause() { web.evaluateJavascript("window.pause && pause(true)", null); super.onPause(); web.onPause(); if (tts != null) tts.stop(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); web.evaluateJavascript("window.pause && pause(false)", null); }
    @Override protected void onDestroy() { if (tts != null) tts.shutdown(); web.destroy(); super.onDestroy(); }
}
