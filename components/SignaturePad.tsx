import { forwardRef, useImperativeHandle, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { WebView } from "react-native-webview";
import { theme } from "../lib/theme";

export type SignaturePadHandle = {
  /** Returns base64 PNG (without data: prefix). Empty string if pad is blank. */
  capture: () => Promise<string>;
  clear: () => void;
};

export type SignatureValue = {
  typed: string;
  drawn: string; // base64 PNG without data: prefix
};

type Props = {
  /** Typed signature value (controlled). */
  typed: string;
  onTypedChange: (v: string) => void;
  /** Called when user taps Clear on the canvas. */
  onCleared?: () => void;
  /** Hide the typed input row. Useful when caller only wants a drawn sig. */
  typedDisabled?: boolean;
};

const HTML = `<!doctype html>
<html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>
  html,body { margin:0; padding:0; background:#fafbfc; height:100%; overscroll-behavior:contain; }
  #wrap { padding:0; }
  canvas { display:block; width:100%; height:160px; background:#ffffff; border:1px solid #e5e7eb; border-radius:10px; touch-action:none; }
  .hint { color:#9ca3af; font: 500 11px -apple-system,system-ui,Roboto; padding:6px 4px 0; }
</style></head>
<body>
<div id="wrap">
  <canvas id="c" width="600" height="200"></canvas>
  <div class="hint">Tap & drag untuk tanda tangan. Tap "Bersihkan" untuk ulang.</div>
</div>
<script>
(function(){
  var c = document.getElementById('c');
  var ctx = c.getContext('2d');
  function resize() {
    var ratio = window.devicePixelRatio || 1;
    var rect = c.getBoundingClientRect();
    c.width = rect.width * ratio;
    c.height = rect.height * ratio;
    ctx.scale(ratio, ratio);
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#0f172a';
  }
  resize();
  window.addEventListener('resize', function(){
    var d = c.toDataURL();
    resize();
    var img = new Image();
    img.onload = function(){ ctx.drawImage(img, 0, 0, c.width/(window.devicePixelRatio||1), c.height/(window.devicePixelRatio||1)); };
    img.src = d;
  });

  var drawing = false;
  var hasInk = false;
  function pt(ev) {
    var t = ev.touches ? ev.touches[0] : ev;
    var rect = c.getBoundingClientRect();
    return { x: t.clientX - rect.left, y: t.clientY - rect.top };
  }
  function down(ev){ ev.preventDefault(); drawing = true; hasInk = true; var p = pt(ev); ctx.beginPath(); ctx.moveTo(p.x, p.y); }
  function move(ev){ if (!drawing) return; ev.preventDefault(); var p = pt(ev); ctx.lineTo(p.x, p.y); ctx.stroke(); }
  function up(ev){ drawing = false; }
  c.addEventListener('touchstart', down, { passive:false });
  c.addEventListener('touchmove',  move, { passive:false });
  c.addEventListener('touchend',   up);
  c.addEventListener('mousedown',  down);
  c.addEventListener('mousemove',  move);
  c.addEventListener('mouseup',    up);
  c.addEventListener('mouseleave', up);

  window.__sigClear = function(){
    ctx.clearRect(0, 0, c.width, c.height);
    hasInk = false;
  };
  window.__sigCapture = function(){
    if (!hasInk) return '';
    var data = c.toDataURL('image/png');
    // strip "data:image/png;base64," prefix
    var i = data.indexOf(',');
    return i >= 0 ? data.substring(i + 1) : data;
  };
})();
true;
</script>
</body></html>`;

export const SignaturePad = forwardRef<SignaturePadHandle, Props>(function SignaturePad(
  { typed, onTypedChange, onCleared, typedDisabled }: Props,
  ref
) {
  const webRef = useRef<WebView>(null);
  const [resolver, setResolver] = useState<((v: string) => void) | null>(null);

  useImperativeHandle(ref, () => ({
    capture: () =>
      new Promise<string>((resolve) => {
        setResolver(() => resolve);
        webRef.current?.injectJavaScript(`(function(){
          var v = window.__sigCapture ? window.__sigCapture() : '';
          window.ReactNativeWebView.postMessage(JSON.stringify({ kind: 'sig', value: v }));
        })(); true;`);
      }),
    clear: () => {
      webRef.current?.injectJavaScript(`window.__sigClear && window.__sigClear(); true;`);
      onCleared?.();
    },
  }), [onCleared]);

  return (
    <View style={styles.wrap}>
      {!typedDisabled && (
        <View style={styles.typedField}>
          <Text style={styles.label}>Nama Penandatangan</Text>
          <TextInput
            value={typed}
            onChangeText={onTypedChange}
            placeholder="Ketik nama lengkap, mis. Budi Santoso"
            placeholderTextColor={theme.color.textFaint}
            style={styles.typedInput}
            autoCapitalize="words"
          />
        </View>
      )}

      <View style={styles.canvasField}>
        <View style={styles.canvasHeader}>
          <Text style={styles.label}>Tanda Tangan Digital</Text>
          <Pressable
            onPress={() => {
              webRef.current?.injectJavaScript(`window.__sigClear && window.__sigClear(); true;`);
              onCleared?.();
            }}
            hitSlop={8}
            style={({ pressed }) => [styles.clearBtn, pressed && { opacity: 0.7 }]}
          >
            <Text style={styles.clearBtnText}>Bersihkan</Text>
          </Pressable>
        </View>
        <View style={styles.canvasWrap}>
          <WebView
            ref={webRef}
            originWhitelist={["*"]}
            source={{ html: HTML }}
            javaScriptEnabled
            scrollEnabled={false}
            style={styles.canvas}
            onMessage={(ev) => {
              try {
                const msg = JSON.parse(ev.nativeEvent.data);
                if (msg.kind === "sig" && resolver) {
                  resolver(typeof msg.value === "string" ? msg.value : "");
                  setResolver(null);
                }
              } catch {
                /* ignore */
              }
            }}
          />
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  label: { fontSize: 11.5, fontWeight: "600", color: theme.color.textBody, letterSpacing: 0.04 * 10 / 10, textTransform: "uppercase", marginBottom: 6 },
  typedField: {},
  typedInput: {
    borderWidth: 1,
    borderColor: theme.color.borderStrong,
    backgroundColor: theme.color.surfaceAlt,
    borderRadius: theme.radius.md,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: theme.color.text,
  },
  canvasField: {},
  canvasHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  clearBtn: {
    backgroundColor: theme.color.danger50,
    borderWidth: 1,
    borderColor: theme.color.danger100,
    borderRadius: theme.radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginBottom: 6,
  },
  clearBtnText: { fontSize: 10.5, fontWeight: "700", color: theme.color.danger, letterSpacing: 0.5 },
  canvasWrap: {
    height: 200,
    borderRadius: theme.radius.md,
    overflow: "hidden",
    backgroundColor: theme.color.surfaceAlt,
  },
  canvas: { flex: 1, backgroundColor: "transparent" },
});
