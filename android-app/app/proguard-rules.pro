# Keep JavascriptInterface methods used by the web app
-keepclassmembers class com.aiobjectdetection.app.MainActivity$AndroidDownloadBridge {
    @android.webkit.JavascriptInterface <methods>;
}
