package pt.masmcar.simulador;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/** Mostra a calculadora embutida na app. Só serve ficheiros locais; qualquer outro endereço é recusado. */
public class Principal extends Activity {
  /** Domínio reservado pela Google para conteúdo local; os pedidos nunca saem do telemóvel. */
  private static final String BASE = "https://appassets.androidplatform.net/";
  private static final int GUARDAR = 1;
  private WebView web;
  private String porGuardar;

  @Override
  protected void onCreate(Bundle estado) {
    super.onCreate(estado);
    if (estado != null) porGuardar = estado.getString("porGuardar");
    final FrameLayout raiz = new FrameLayout(this);
    raiz.setBackgroundColor(getColor(R.color.noite));
    web = new WebView(this);
    web.setBackgroundColor(getColor(R.color.noite));
    raiz.addView(web, new FrameLayout.LayoutParams(-1, -1));
    // O Android 15 desenha a app por baixo das barras do sistema: compensar, incluindo o teclado
    if (Build.VERSION.SDK_INT >= 30) {
      getWindow().setDecorFitsSystemWindows(false);
      raiz.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
        @Override
        public WindowInsets onApplyWindowInsets(View v, WindowInsets w) {
          Insets i = w.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
          v.setPadding(i.left, i.top, i.right, i.bottom);
          return WindowInsets.CONSUMED;
        }
      });
    }
    setContentView(raiz);

    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true); // guarda simulações e cenários neste telemóvel
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    web.setWebViewClient(new Local());
    web.addJavascriptInterface(new Ponte(), "MasmApp");
    web.loadUrl(BASE + "index.html");
  }

  @Override
  protected void onSaveInstanceState(Bundle b) {
    super.onSaveInstanceState(b);
    b.putString("porGuardar", porGuardar);
  }

  @Override
  protected void onDestroy() {
    if (web != null) { ((FrameLayout) web.getParent()).removeView(web); web.destroy(); web = null; }
    super.onDestroy();
  }

  private void aviso(String t) { Toast.makeText(this, t, Toast.LENGTH_LONG).show(); }

  private final class Local extends WebViewClient {
    @Override
    public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
      String u = r.getUrl().toString();
      if (u.startsWith(BASE)) {
        String nome = u.substring(BASE.length());
        String tipo = nome.endsWith(".html") ? "text/html" : nome.endsWith(".woff2") ? "font/woff2" : null;
        if (tipo != null) {
          try { return new WebResourceResponse(tipo, nome.endsWith(".html") ? "utf-8" : null, getAssets().open(nome)); }
          catch (IOException e) { /* não existe: resposta vazia abaixo */ }
        }
      }
      return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, new ByteArrayInputStream(new byte[0]));
    }

    @Override
    public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !r.getUrl().toString().startsWith(BASE); }
  }

  /** Funções do telemóvel usadas pela página (window.MasmApp) */
  private final class Ponte {
    @JavascriptInterface
    public String versao() {
      try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; }
      catch (android.content.pm.PackageManager.NameNotFoundException e) { return ""; }
    }

    @JavascriptInterface
    public void copiar(final String t) {
      runOnUiThread(new Runnable() { @Override public void run() {
        ((ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("Simulação MASM CAR", t));
      } });
    }

    @JavascriptInterface
    public void partilhar(final String t) {
      runOnUiThread(new Runnable() { @Override public void run() {
        Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, t);
        startActivity(Intent.createChooser(i, "Enviar simulação"));
      } });
    }

    @JavascriptInterface
    public void imprimir(final String nome) {
      runOnUiThread(new Runnable() { @Override public void run() {
        if (web == null) return;
        PrintAttributes a = new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build();
        ((PrintManager) getSystemService(Context.PRINT_SERVICE)).print(nome, web.createPrintDocumentAdapter(nome), a);
      } });
    }

    @JavascriptInterface
    public void guardar(final String nome, final String texto) {
      runOnUiThread(new Runnable() { @Override public void run() {
        porGuardar = texto;
        Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("text/csv").putExtra(Intent.EXTRA_TITLE, nome);
        try { startActivityForResult(i, GUARDAR); }
        catch (ActivityNotFoundException e) { porGuardar = null; aviso("Este telemóvel não tem gestor de ficheiros"); }
      } });
    }
  }

  @Override
  protected void onActivityResult(int pedido, int res, Intent dados) {
    super.onActivityResult(pedido, res, dados);
    if (pedido != GUARDAR) return;
    String t = porGuardar;
    porGuardar = null;
    Uri u = dados == null ? null : dados.getData();
    if (res != RESULT_OK || u == null || t == null) return;
    try (OutputStream o = getContentResolver().openOutputStream(u)) {
      if (o == null) throw new IOException();
      o.write(t.getBytes(StandardCharsets.UTF_8));
      aviso("Ficheiro guardado");
    } catch (IOException e) { aviso("Não foi possível guardar o ficheiro"); }
  }
}
