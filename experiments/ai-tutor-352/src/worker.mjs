import { SYSTEM, LINKS } from './reference.mjs';
import { SITE } from './site.mjs';
import { CLIENT } from './client.mjs';

const MODEL = '@cf/google/gemma-4-26b-a4b-it';
const safeHeaders = {
  'cache-control': 'no-store', 'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer', 'x-frame-options': 'DENY'
};
const json = (payload, status = 200) => new Response(JSON.stringify(payload), {
  status, headers: { ...safeHeaders, 'content-type': 'application/json; charset=utf-8' }
});
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'GET' && url.pathname === '/') {
      return new Response(SITE, {headers: {...safeHeaders,'content-type':'text/html; charset=utf-8',
        'content-security-policy':"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"}});
    }
    if (request.method === 'GET' && url.pathname === '/client.js') {
      return new Response(CLIENT, { headers: {...safeHeaders,'content-type':'text/javascript; charset=utf-8'} });
    }
    if (request.method === 'GET' && url.pathname === '/health') {
      return json({mode:'server-only', aiBinding: Boolean(env.AI), model: MODEL, freePlanRequired: true});
    }
    if (url.pathname !== '/ask') return json({error:'Адрес не найден'}, 404);
    if (request.method !== 'POST') return json({error:'Требуется POST'}, 405);
    if (!env.AI || !env.PER_CLIENT || !env.TOTAL) return json({error:'Пилот не настроен для бесплатного серверного ИИ'},503);
    if (Number(request.headers.get('content-length') || '0') > 1600) return json({error:'Вопрос слишком длинный'},413);
    if (!request.headers.get('content-type')?.startsWith('application/json')) return json({error:'Ожидается JSON'},415);
    let input;
    try { input=await request.json(); } catch { return json({error:'Некорректный JSON'},400); }
    const question = typeof input?.question === 'string' ? input.question.trim() : '';
    if (input?.section !== 352 || question.length < 10 || question.length > 280) {
      return json({error:'Пилот работает только с вопросами по § 352 длиной 10–280 символов'},422);
    }
    // Эти лимиты приблизительные и распределены по площадкам Cloudflare.
    // Жёсткая гарантия нулевых расходов — СТРОГО тариф Workers Free.
    const person = request.headers.get('cf-connecting-ip') || 'anonymous';
    try {
      const a = await env.PER_CLIENT.limit({key:person});
      if (!a.success) return json({error:'Слишком много вопросов. Попробуйте позже.'},429);
      const b = await env.TOTAL.limit({key:'all'});
      if (!b.success) return json({error:'Лимит бесплатного пилота временно исчерпан.'},429);
    } catch { return json({error:'Проверка лимита недоступна; запрос не отправлен модели.'},503); }
    try {
      const reply = await env.AI.run(MODEL, {
        messages:[{role:'system',content:SYSTEM},{role:'user',content:question}],
        temperature:0.1,max_completion_tokens:220,
        chat_template_kwargs:{enable_thinking:false}
      }, {rejectIfBusy:true});
      const hint = reply?.choices?.[0]?.message?.content ?? reply?.response;
      if (typeof hint !== 'string' || hint.trim().length < 5) {
        return json({error:'Не удалось получить понятную подсказку. Откройте доказательство в PDF.'},502);
      }
      return json({hint:hint.trim().slice(0,1500), reference:'Киселёв, § 352, рис. 305', links:LINKS});
    } catch {
      return json({error:'Сейчас бесплатный ИИ недоступен. Откройте доказательство в PDF.'},503);
    }
  }
};
