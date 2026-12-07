package ir.mojban.lohhe;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.DownloadListener;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.Toast;

import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewClientCompat;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

/**
 * اپ اندروید «لوحه نگهبانی» — WebView کامل آفلاین.
 * محتوای اپ (index.html و بقیه فایل‌ها) از assets خوانده و با آدرس
 * https://appassets.androidplatform.net سرو می‌شود تا localStorage و
 * Service Worker روی یک مبدأ https معتبر کار کنند.
 * خروجی‌ها (PDF/Excel/عکس/پشتیبان) با data-URI به DownloadListener می‌رسند
 * و در پوشه Downloads ذخیره می‌شوند؛ بازیابی پشتیبان با انتخاب‌گر فایل.
 */
public class MainActivity extends Activity {

    private WebView web;
    private ValueCallback<Uri[]> fileCb;
    private static final int FILE_REQ = 41;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        web = new WebView(this);
        setContentView(web);

        final WebViewAssetLoader assetLoader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        WebSettings st = web.getSettings();
        st.setJavaScriptEnabled(true);
        st.setDomStorageEnabled(true);
        st.setDatabaseEnabled(true);
        /* نشانه‌ی حالت اپ: اپ صفحه را می‌شناسد و خروجی‌ها را data-URI می‌کند */
        st.setUserAgentString(st.getUserAgentString() + " lohhe-app");
        web.setBackgroundColor(0xFFEEF2F7);

        web.setWebViewClient(new WebViewClientCompat() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return assetLoader.shouldInterceptRequest(r.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if ("appassets.androidplatform.net".equals(u.getHost())) return false;
                /* لینک بیرونی در مرورگر باز می‌شود */
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, u));
                } catch (Exception ignored) {
                }
                return true;
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb,
                                             FileChooserParams params) {
                if (fileCb != null) fileCb.onReceiveValue(null);
                fileCb = cb;
                try {
                    Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    i.setType("*/*");
                    startActivityForResult(Intent.createChooser(i, "انتخاب فایل پشتیبان"), FILE_REQ);
                } catch (Exception e) {
                    fileCb = null;
                    Toast.makeText(MainActivity.this, "انتخاب فایل ممکن نیست", Toast.LENGTH_SHORT).show();
                    return false;
                }
                return true;
            }
        });

        web.setDownloadListener((url, userAgent, contentDisposition, mimetype, length) ->
                saveDownload(url, contentDisposition, mimetype));

        web.loadUrl("https://appassets.androidplatform.net/assets/index.html");
    }

    /** ذخیره خروجی‌ها (data: URI) در پوشه Downloads */
    private void saveDownload(String url, String contentDisposition, String mimetype) {
        try {
            int b64 = url.indexOf("base64,");
            if (url.startsWith("data:") && b64 > 0) {
                String mime = url.substring(5, url.indexOf(';'));
                byte[] data = Base64.decode(url.substring(b64 + 7), Base64.DEFAULT);
                String fname = pickName(contentDisposition, mime.isEmpty() ? mimetype : mime);
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues cv = new ContentValues();
                    cv.put(MediaStore.MediaColumns.DISPLAY_NAME, fname);
                    cv.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                    cv.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                    Uri uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv);
                    try (OutputStream os = getContentResolver().openOutputStream(uri)) {
                        os.write(data);
                    }
                    Toast.makeText(this, "در Downloads ذخیره شد: " + fname, Toast.LENGTH_LONG).show();
                } else {
                    File dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                    File f = new File(dir, fname);
                    try (FileOutputStream fo = new FileOutputStream(f)) {
                        fo.write(data);
                    }
                    Toast.makeText(this, "ذخیره شد: " + f.getPath(), Toast.LENGTH_LONG).show();
                }
            } else {
                startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
            }
        } catch (Exception e) {
            Toast.makeText(this, "خطا در ذخیره فایل", Toast.LENGTH_LONG).show();
        }
    }

    private String pickName(String contentDisposition, String mime) {
        String fname = null;
        if (contentDisposition != null && contentDisposition.contains("filename")) {
            fname = contentDisposition.substring(contentDisposition.indexOf("filename") + 8)
                    .replace("=", "").replace("\"", "").replace(";", "").replace(" ", "").trim();
        }
        if (fname == null || fname.isEmpty()) {
            String ext = ".bin";
            if (mime != null) {
                if (mime.contains("pdf")) ext = ".pdf";
                else if (mime.contains("spreadsheetml") || mime.contains("excel")) ext = ".xlsx";
                else if (mime.contains("png")) ext = ".png";
                else if (mime.contains("json")) ext = ".json";
                else if (mime.contains("jpeg")) ext = ".jpg";
            }
            fname = "lohhe-" + System.currentTimeMillis() + ext;
        }
        return fname.replaceAll("[\\\\/:*?\"<>|]", "_");
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == FILE_REQ && fileCb != null) {
            Uri[] out = null;
            if (res == RESULT_OK && data != null && data.getData() != null) {
                out = new Uri[]{data.getData()};
            }
            fileCb.onReceiveValue(out);
            fileCb = null;
        } else {
            super.onActivityResult(req, res, data);
        }
    }

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }
}
