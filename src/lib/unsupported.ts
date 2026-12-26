/**
 * For browsers without regex lookbehind (iOS below 16.4): `tokenize` throws when the app loads,
 * so the page shows but nothing works. This runs as an inline script in the head, so it is
 * written in old syntax and needs nothing from the bundle. The root route gives it the CSP nonce.
 */
export const UNSUPPORTED_BROWSER_SCRIPT = `(function () {
  try {
    new RegExp("(?<=a)b");
    return;
  } catch (error) {}
  function show() {
    var box = document.createElement("div");
    box.setAttribute("role", "alert");
    box.style.cssText = "padding:16px;background:#fbe9e7;color:#1a1a1a;font:16px/1.5 sans-serif";
    var messages = [
      ["uz", "Bu brauzer eskirgan, shuning uchun Savod360 ishlamaydi. iPhone yoki iPad’da iOS 16.4 yoki undan yangisi kerak. Qurilmangizni yangilang yoki boshqa qurilmadan kiring."],
      ["en", "This browser is too old, so Savod360 does not work. An iPhone or iPad needs iOS 16.4 or later. Update your device or use another one."]
    ];
    for (var i = 0; i < messages.length; i++) {
      var line = document.createElement("p");
      line.lang = messages[i][0];
      line.appendChild(document.createTextNode(messages[i][1]));
      box.appendChild(line);
    }
    document.body.insertBefore(box, document.body.firstChild);
  }
  document.addEventListener("DOMContentLoaded", show);
})();`;
