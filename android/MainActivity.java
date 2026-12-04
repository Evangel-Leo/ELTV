package com.majorlab.simulator;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.Collections;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import javax.net.ssl.HttpsURLConnection;
import org.json.JSONObject;

public final class MainActivity extends Activity {
    private static final String ASSET_HOST = "appassets.androidplatform.net";
    private static final String ASSET_PREFIX = "/assets/";
    private static final String HOME_PAGE = "https://" + ASSET_HOST + ASSET_PREFIX + "index.html";
    private static final int MAX_RESPONSE_BYTES = 1024 * 1024;
    private final ExecutorService dataRequests = Executors.newFixedThreadPool(3);
    private WebView browser;

    @Override
    public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(Color.rgb(18, 27, 40));
        getWindow().setNavigationBarColor(Color.rgb(18, 27, 40));

        browser = new WebView(this);
        browser.setBackgroundColor(Color.rgb(16, 22, 32));
        browser.getSettings().setJavaScriptEnabled(true);
        browser.getSettings().setDomStorageEnabled(true);
        browser.getSettings().setAllowContentAccess(false);
        browser.getSettings().setAllowFileAccess(false);
        browser.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (isLocal(url)) return false;
                if (request.isForMainFrame() && "https".equals(url.getScheme())) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, url));
                    } catch (ActivityNotFoundException ignored) {
                        // The device has no app to open external links.
                    }
                }
                return true;
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                String path = url.getPath();
                if (isLocal(url) && path != null && path.startsWith(ASSET_PREFIX) && !path.contains("..")) {
                    String asset = path.substring(ASSET_PREFIX.length());
                    try {
                        return new WebResourceResponse(mimeType(asset), "UTF-8", getAssets().open(asset));
                    } catch (IOException ignored) {
                        // The URL does not map to a bundled asset.
                    }
                }
                return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
                        Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
            }
        });
        browser.addJavascriptInterface(new ScoreRefresh(), "MajorAndroid");
        setContentView(browser);
        browser.loadUrl(HOME_PAGE);
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (browser != null) {
            browser.evaluateJavascript("if (window.eltvForeground) window.eltvForeground()", null);
        }
    }

    @Override
    protected void onPause() {
        if (browser != null) {
            browser.evaluateJavascript("if (window.eltvBackground) window.eltvBackground()", null);
        }
        super.onPause();
    }

    @Override
    public void onBackPressed() {
        browser.evaluateJavascript("window.majorBack ? window.majorBack() : false", handled -> {
            if (!"true".equals(handled)) finish();
        });
    }

    @Override
    protected void onDestroy() {
        dataRequests.shutdownNow();
        browser.removeJavascriptInterface("MajorAndroid");
        browser.destroy();
        super.onDestroy();
    }

    public final class ScoreRefresh {
        @JavascriptInterface
        public void setChromeColor(String value) {
            if (value == null || !value.matches("#[0-9a-fA-F]{6}")) return;
            int color = Color.parseColor(value);
            runOnUiThread(() -> {
                if (isDestroyed()) return;
                getWindow().setStatusBarColor(color);
                getWindow().setNavigationBarColor(color);
            });
        }

        @JavascriptInterface
        public void requestDataset(String url, int requestId) {
            if (dataRequests.isShutdown()) return;
            dataRequests.execute(() -> {
                String response;
                long retryAfterMs = 0;
                try {
                    response = JSONObject.quote(fetchDataset(url));
                } catch (IOException | IllegalArgumentException error) {
                    response = "null";
                    if (error instanceof RetryRequest) retryAfterMs = ((RetryRequest) error).delayMs;
                }
                String result = response;
                long retry = retryAfterMs;
                runOnUiThread(() -> {
                    if (isDestroyed()) return;
                    String currentUrl = browser.getUrl();
                    if (currentUrl != null &&
                            HOME_PAGE.equals(Uri.parse(currentUrl).buildUpon().fragment(null).build().toString())) {
                        browser.evaluateJavascript("window.receiveDataset(" + requestId + "," + result + "," + retry + ")", null);
                    }
                });
            });
        }
    }

    private static boolean isLocal(Uri uri) {
        return "https".equals(uri.getScheme()) && ASSET_HOST.equals(uri.getHost());
    }

    private static String mimeType(String path) {
        if (path.endsWith(".html")) return "text/html";
        if (path.endsWith(".js")) return "application/javascript";
        if (path.endsWith(".css")) return "text/css";
        if (path.endsWith(".svg")) return "image/svg+xml";
        if (path.endsWith(".webp")) return "image/webp";
        if (path.endsWith(".png")) return "image/png";
        return "application/octet-stream";
    }

    private static final class RetryRequest extends IOException {
        private static final long serialVersionUID = 1L;
        final long delayMs;

        RetryRequest(String value) {
            long millis = 0;
            if (value != null) {
                try {
                    millis = Math.max(0, Math.min(86400, Long.parseLong(value))) * 1000;
                } catch (NumberFormatException error) {
                    try {
                        millis = ZonedDateTime.parse(value, DateTimeFormatter.RFC_1123_DATE_TIME)
                                .toInstant().toEpochMilli() - System.currentTimeMillis();
                    } catch (DateTimeParseException ignored) {
                        // Fall back to the application retry schedule.
                    }
                }
            }
            delayMs = Math.max(0, Math.min(86400000, millis));
        }
    }

    private static String fetchDataset(String value) throws IOException {
        URI source = URI.create(value);
        if (!"https".equalsIgnoreCase(source.getScheme()) || source.getHost() == null ||
                source.getRawUserInfo() != null || source.getRawFragment() != null) {
            throw new IOException("Invalid HTTPS source");
        }
        HttpsURLConnection connection = (HttpsURLConnection) source.toURL().openConnection();
        connection.setConnectTimeout(8000);
        connection.setReadTimeout(10000);
        connection.setInstanceFollowRedirects(false);
        boolean wikipedia = "en.wikipedia.org".equals(source.getHost()) &&
                source.getPath().equals("/w/rest.php/v1/page/PGL_Major_Singapore_2026/html");
        connection.setRequestProperty("Accept", wikipedia ? "text/html" : "application/json");
        if (wikipedia) connection.setRequestProperty("User-Agent", "ELTV/3.2 (Android CS2 Major simulator)");
        try {
            int status = connection.getResponseCode();
            if (status == 429 || status == 503) throw new RetryRequest(connection.getHeaderField("Retry-After"));
            if (status != 200) throw new IOException("Could not load results");
            if (connection.getContentLengthLong() > MAX_RESPONSE_BYTES) throw new IOException("Response too large");
            try (InputStream input = connection.getInputStream();
                    ByteArrayOutputStream output = new ByteArrayOutputStream()) {
                byte[] buffer = new byte[8192];
                int read;
                while ((read = input.read(buffer)) != -1) {
                    if (output.size() + read > MAX_RESPONSE_BYTES) throw new IOException("Response too large");
                    output.write(buffer, 0, read);
                }
                return output.toString("UTF-8");
            }
        } finally {
            connection.disconnect();
        }
    }
}
