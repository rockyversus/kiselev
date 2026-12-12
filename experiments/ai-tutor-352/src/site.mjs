export const SITE = `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>Помощник по § 352 — Киселёв (закрытый пилот)</title>
<style>
:root{color-scheme:light;font:17px/1.5 system-ui,sans-serif;background:#f7f4eb;color:#243c31}
*{box-sizing:border-box}body{margin:0}main{max-width:770px;margin:6vh auto;padding:0 20px 65px}
a{color:#1c5a47}h1{font:normal clamp(1.85rem,5vw,2.8rem)/1.15 Georgia,serif}label{display:block;font-weight:650;margin:18px 0 6px}
textarea{width:100%;min-height:105px;border:1px solid #92a99c;border-radius:8px;padding:13px;font:inherit;background:white;color:inherit}
button{border:0;border-radius:7px;background:#315e48;color:#fff;padding:12px 20px;min-height:46px;font:inherit;cursor:pointer}
button:disabled{opacity:.6;cursor:wait}#reply{white-space:pre-wrap;background:#fffdf7;border-left:4px solid #b89b5b;padding:14px;margin:20px 0}
small,.note{color:#56645c}nav{display:flex;gap:14px;flex-wrap:wrap;margin:20px 0}
</style></head><body><main>
<p class="note">Исследовательский прототип · не опубликован в библиотеке</p>
<h1>Почему эти углы прямые?</h1>
<p>Задайте вопрос о доказательстве § 352. ИИ предложит следующий шаг рассуждения. Его подсказки могут ошибаться: правильный текст — в учебнике.</p>
<form id="ask"><label for="question">Ваш вопрос по §§ 351–352</label>
<textarea id="question" minlength="10" maxlength="280" required placeholder="Почему два равных смежных угла должны быть прямыми?"></textarea>
<button id="send" type="submit">Получить подсказку</button></form>
<div id="reply" role="status" aria-live="polite" hidden></div>
<nav><a href="https://rockyversus.github.io/kiselev/assets/kiselev-stereometry-book-1.pdf#page=15">Доказательство в PDF, с. 15</a>
<a href="https://rockyversus.github.io/kiselev/interactive/#p351">Повернуть прямую на чертеже</a></nav>
<p class="note"><small>Вопрос передаётся на сервер Cloudflare Workers AI. Мы не добавляем аккаунты, аналитику и хранение истории беседы. При исчерпании бесплатного лимита подсказки временно отключаются. Автор учебника — А. П. Киселёв (1914); современная редакция — Вадим Ступников. Интерактивный помощник не заменяет доказательство.</small></p>
</main><script defer src="/client.js"></script></body></html>`;
