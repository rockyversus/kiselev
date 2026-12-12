export const CLIENT = String.raw`
'use strict';
const form = document.getElementById('ask');
const question = document.getElementById('question');
const output = document.getElementById('reply');
const send = document.getElementById('send');
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!question.value.trim()) return;
  send.disabled = true;
  output.hidden = false;
  output.textContent = 'Проверяю фрагмент…';
  try {
    const response = await fetch('/ask', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ section: 352, question: question.value.trim() })
    });
    const body = await response.json();
    output.textContent = response.ok ? body.hint : body.error;
  } catch {
    output.textContent = 'Нет соединения с сервером. Откройте доказательство в учебнике.';
  } finally {
    send.disabled = false;
  }
});
`;
