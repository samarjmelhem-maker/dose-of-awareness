# Adding Dr Salma to an existing mobile app

An app that already exists (a university app, a ministry app, a clinic's app) can show Dr Salma as one of its screens. There are two ways:

- **A web view pointed at the hosted address.** A few lines of code. Dr Salma stays up to date by herself, because the screen shows the published app. Recommended.
- **A copy of the `public/` folder inside the app.** Works on the very first opening without a connection, but the copy must be replaced whenever the knowledge changes.

This guide is for the developer of the host app. The snippets are complete and short on purpose.

## The address to load

```
https://samarjmelhem-maker.github.io/dose-of-awareness/dr-salma/public/index.html?embed=1
```

| Ending | Effect |
|---|---|
| `?embed=1` | Embedded mode: no preview ribbon, no offer to install, no offline worker registered in the host app's web view |
| `&lang=en` | Opens in English. Without it the app opens in Arabic, or in the language the person chose last time |
| `#learn`, `#journey`, `#myths`, `#visit` | Opens on that screen. Example: `…index.html?embed=1&lang=en#journey` |

Use the full address ending in `public/index.html`: the short address forwards with a page refresh and would drop the endings.

Replace the first part with the institution's own address once the app moves there (the value of `siteUrl` in the settings file).

## What the host app must take care of

1. **JavaScript and local storage on.** The app is a JavaScript app and keeps the conversation on the phone.
2. **Links to sources open outside.** Every source link leads to another site (a ministry, the WHO, a journal). Open these in the phone's browser, not inside the web view, so that the person can come back to Dr Salma with the back button. The emergency link `tel:911` must reach the phone's dialler.
3. **The microphone, only if the live conversation is on.** As shipped it is off and no permission is needed. If the campaign switches it on, the host app must declare the microphone permission and pass the web view's request to the system, as shown in each snippet.
4. **No injected scripts and no rewritten content.** The medical texts must reach the person exactly as reviewed.

**You should see**, when the screen opens: Dr Salma, her greeting and the question buttons, without the yellow ribbon, fitting the screen with no sideways scroll.

## Android (Kotlin)

`AndroidManifest.xml`:

```xml
<uses-permission android:name="android.permission.INTERNET" />
<!-- only if the live conversation is switched on -->
<uses-permission android:name="android.permission.RECORD_AUDIO" />
<uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />
```

The screen:

```kotlin
import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Bundle
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat

class DrSalmaActivity : AppCompatActivity() {
    private val home = "samarjmelhem-maker.github.io"
    private val start = "https://$home/dose-of-awareness/dr-salma/public/index.html?embed=1"
    private var waiting: PermissionRequest? = null
    private val askMic = registerForActivityResult(ActivityResultContracts.RequestPermission()) { ok ->
        waiting?.let { if (ok) it.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE)) else it.deny() }
        waiting = null
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val web = WebView(this)
        setContentView(web)
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        web.settings.mediaPlaybackRequiresUserGesture = true

        web.webViewClient = object : WebViewClient() {
            // Dr Salma's own pages stay here; every other link opens outside.
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                if (request.url.host == home) return false
                startActivity(Intent(Intent.ACTION_VIEW, request.url))
                return true
            }
        }
        web.webChromeClient = object : WebChromeClient() {
            // Only reached when the live conversation is switched on.
            override fun onPermissionRequest(request: PermissionRequest) {
                if (request.origin.host != home || PermissionRequest.RESOURCE_AUDIO_CAPTURE !in request.resources) {
                    request.deny(); return
                }
                val granted = ContextCompat.checkSelfPermission(this@DrSalmaActivity, Manifest.permission.RECORD_AUDIO)
                if (granted == PackageManager.PERMISSION_GRANTED) {
                    request.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE))
                } else {
                    waiting = request
                    askMic.launch(Manifest.permission.RECORD_AUDIO)
                }
            }
        }
        web.loadUrl(start) // add "&lang=en" for English
    }
}
```

## iOS (Swift)

`Info.plist`, only if the live conversation is switched on: the key **Privacy - Microphone Usage Description** (`NSMicrophoneUsageDescription`) with a sentence such as "To talk with Dr Salma by voice. Your voice is not recorded."

The screen:

```swift
import UIKit
import WebKit

final class DrSalmaViewController: UIViewController, WKNavigationDelegate, WKUIDelegate {
    private let home = "samarjmelhem-maker.github.io"
    private var web: WKWebView!

    override func viewDidLoad() {
        super.viewDidLoad()
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        web = WKWebView(frame: view.bounds, configuration: config)
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        web.navigationDelegate = self
        web.uiDelegate = self
        view.addSubview(web)
        let start = "https://\(home)/dose-of-awareness/dr-salma/public/index.html?embed=1" // add "&lang=en" for English
        web.load(URLRequest(url: URL(string: start)!))
    }

    // Dr Salma's own pages stay here; every other link opens outside.
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { decisionHandler(.cancel); return }
        if url.host == home || url.scheme == "about" { decisionHandler(.allow); return }
        UIApplication.shared.open(url)
        decisionHandler(.cancel)
    }

    // Links that ask for a new window (the source links) also open outside.
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = action.request.url { UIApplication.shared.open(url) }
        return nil
    }

    // Only reached when the live conversation is switched on.
    func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin,
                 initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType,
                 decisionHandler: @escaping (WKPermissionDecision) -> Void) {
        decisionHandler(origin.host == home && type == .microphone ? .grant : .deny)
    }
}
```

## React Native

Uses the package `react-native-webview`.

```jsx
import React from "react";
import { Linking } from "react-native";
import { WebView } from "react-native-webview";

const HOME = "samarjmelhem-maker.github.io";

export default function DrSalmaScreen({ lang = "ar" }) {
  const uri = `https://${HOME}/dose-of-awareness/dr-salma/public/index.html?embed=1${lang === "en" ? "&lang=en" : ""}`;
  const openOutside = (url) => { Linking.openURL(url); return false; };
  return (
    <WebView
      source={{ uri }}
      javaScriptEnabled
      domStorageEnabled
      allowsInlineMediaPlayback
      setSupportMultipleWindows={false}
      // Dr Salma's own pages stay here; every other link opens outside.
      onShouldStartLoadWithRequest={(req) => {
        const inside = req.url.startsWith(`https://${HOME}/`) || req.url.startsWith("about:");
        return inside ? true : openOutside(req.url);
      }}
      // Only needed when the live conversation is switched on (iOS 15 and later).
      mediaCapturePermissionGrantType="grantIfSameHostElsePrompt"
    />
  );
}
```

For the microphone on Android, add the two permissions from the Android section to the host app's manifest and ask for `RECORD_AUDIO` with `PermissionsAndroid.request` before the screen opens.

## Flutter

Uses the packages `webview_flutter` and `url_launcher`.

```dart
import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:webview_flutter/webview_flutter.dart';

class DrSalmaScreen extends StatefulWidget {
  const DrSalmaScreen({super.key, this.lang = 'ar'});
  final String lang;
  @override
  State<DrSalmaScreen> createState() => _DrSalmaScreenState();
}

class _DrSalmaScreenState extends State<DrSalmaScreen> {
  static const home = 'samarjmelhem-maker.github.io';
  late final WebViewController controller;

  @override
  void initState() {
    super.initState();
    final start = Uri.parse(
        'https://$home/dose-of-awareness/dr-salma/public/index.html?embed=1${widget.lang == 'en' ? '&lang=en' : ''}');
    controller = WebViewController(
      // Only reached when the live conversation is switched on.
      onPermissionRequest: (request) => request.grant(),
    )
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setNavigationDelegate(NavigationDelegate(
        // Dr Salma's own pages stay here; every other link opens outside.
        onNavigationRequest: (request) {
          final url = Uri.parse(request.url);
          if (url.host == home || url.scheme == 'about') return NavigationDecision.navigate;
          launchUrl(url, mode: LaunchMode.externalApplication);
          return NavigationDecision.prevent;
        },
      ))
      ..loadRequest(start);
  }

  @override
  Widget build(BuildContext context) =>
      Scaffold(body: SafeArea(child: WebViewWidget(controller: controller)));
}
```

For the microphone, add the Android permissions and the iOS `Info.plist` key named above to the host app.

## The language

- Pass `&lang=en` when the host app is in English; pass nothing, or `&lang=ar`, when it is in Arabic.
- The person can still switch language inside Dr Salma (the "more" menu). The choice is remembered on the phone and wins next time over the address, unless the address names a language.
- Page direction (right to left for Arabic) is set by Dr Salma herself. The host app needs to do nothing.

## The alternative: a copy inside the app

1. Download the repository (green **Code** button, **Download ZIP**) and take the folder `dr-salma/public/` as it is. Do not rename its inner folders: every path inside is relative.
2. Add the folder to the host app's assets (Android: `app/src/main/assets/drsalma/`; iOS: a folder reference in the app bundle; React Native and Flutter: the platform's asset folder).
3. Serve the folder to the web view over an `https://` address that the app itself answers. The app is built from JavaScript modules, which web views refuse to load from a plain `file://` address.
   - Android: `androidx.webkit.WebViewAssetLoader` with the path handler for `/assets/`, then load `https://appassets.androidplatform.net/assets/drsalma/index.html?embed=1`.
   - iOS: a `WKURLSchemeHandler` for a custom scheme that returns the files with their content types, then load `yourscheme://drsalma/index.html?embed=1`.
   - React Native and Flutter: a small local server package, or the same two native mechanisms.
4. Keep the link handling from the snippets above: only the local address stays inside.

**You should see** Dr Salma open in aeroplane mode on a phone that has never opened her before.

What this route costs in upkeep: every change to the knowledge base (a corrected answer, a newly reviewed topic) reaches the host app only when the folder is copied again and the host app is released again. With the hosted address, the same change reaches everyone within minutes. For medical content, the hosted address is the safer choice.

The projects in `dr-salma/android/` and `dr-salma/ios/` are working examples of the copy route: they wrap the same folder with Capacitor.

## Showing Dr Salma inside a web page

A website can show her in a frame:

```html
<iframe src="https://samarjmelhem-maker.github.io/dose-of-awareness/dr-salma/public/index.html?embed=1"
        title="Dr Salma, AI health educator" width="100%" height="720"
        style="border:0;max-width:480px" loading="lazy"></iframe>
```

Inside a frame the microphone is not available. Dr Salma then shows a button "Open Dr Salma on her own page" in place of the microphone, which opens the address in `siteUrl`. When the optional server hosts the app, the sites allowed to frame it are listed in its setting `FRAME_ANCESTORS` ([guide-server.md](guide-server.md)).

## Troubleshooting

| What happens | What to do |
|---|---|
| A white screen | JavaScript or local storage is off in the web view (point 1), or the address is not the full one ending in `index.html?embed=1`. |
| Source links open inside the web view and the person is stuck | The link handling is missing or the host name in it is wrong (the constant `home` in the snippets). |
| The yellow ribbon shows | `?embed=1` is missing from the address. |
| It opens in Arabic although `&lang=en` was passed | The `&lang=en` must come before any `#screen` part. |
| The microphone button does nothing | The live conversation is on but the permission is not declared or not passed on (point 3). |
| The copy inside the app shows a blank page | It was loaded from a `file://` address. Serve it as in step 3. |
| The emergency number does not dial | `tel:` links are being blocked. Let every address that is not Dr Salma's own open outside, as in the snippets. |
