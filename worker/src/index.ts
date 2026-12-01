export interface Env {
  FIREBASE_PROJECT_ID: string;
  FIREBASE_WEB_API_KEY: string;
  WHATSAPP_ACCESS_TOKEN: string;
  WHATSAPP_PHONE_NUMBER_ID: string;
  ALLOWED_ORIGIN: string;
}

function corsHeaders(origin: string) {
  return {
    'Access-Control-Allow-Origin': origin || '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization'
  };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders(env.ALLOWED_ORIGIN) });
    }

    const url = new URL(request.url);
    if (url.pathname !== '/api/notify-access' || request.method !== 'POST') {
      return new Response('Not Found', { status: 404, headers: corsHeaders(env.ALLOWED_ORIGIN) });
    }

    try {
      const authHeader = request.headers.get('Authorization') || '';
      const idToken = authHeader.replace('Bearer ', '').trim();
      if (!idToken) {
        return new Response(JSON.stringify({ error: 'Token ausente' }), {
          status: 401,
          headers: corsHeaders(env.ALLOWED_ORIGIN)
        });
      }

      // 1. Valida o ID Token do cliente no Firebase Auth REST API
      const lookupRes = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${env.FIREBASE_WEB_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken })
        }
      );

      if (!lookupRes.ok) {
        return new Response(JSON.stringify({ error: 'Token inválido' }), {
          status: 401,
          headers: corsHeaders(env.ALLOWED_ORIGIN)
        });
      }

      const lookupData: any = await lookupRes.json();
      const uid = lookupData.users?.[0]?.localId;
      if (!uid) {
        return new Response(JSON.stringify({ error: 'Usuário não encontrado' }), {
          status: 401,
          headers: corsHeaders(env.ALLOWED_ORIGIN)
        });
      }

      const body: any = await request.json();
      const { evento, nome, telefone, email } = body;

      // 2. Busca configurações do WhatsApp no Firestore
      const cfgRes = await fetch(
        `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/settings/whatsapp`,
        { headers: { Authorization: `Bearer ${idToken}` } }
      );

      // Se o administrador desativou notificações ou não preencheu o número oficial, encerra sem erro
      if (!cfgRes.ok) {
        return new Response(JSON.stringify({ skipped: 'Configurações do WhatsApp ausentes' }), {
          status: 200,
          headers: corsHeaders(env.ALLOWED_ORIGIN)
        });
      }

      const cfgDoc: any = await cfgRes.json();
      const fields = cfgDoc.fields || {};
      const notificacoesAtivas = fields.notificacoesAtivas?.booleanValue ?? false;
      const numeroOficialSalao = fields.numeroOficialSalao?.stringValue || '';
      const nomeEstabelecimento = fields.nomeEstabelecimento?.stringValue || 'Salão';
      const alertarLogin = fields.alertarLogin?.booleanValue ?? true;
      const alertarNovoCadastro = fields.alertarNovoCadastro?.booleanValue ?? true;
      const nomeTemplateMeta = fields.nomeTemplateMeta?.stringValue || 'alerta_acesso_cliente';

      if (!notificacoesAtivas || !numeroOficialSalao) {
        return new Response(JSON.stringify({ skipped: 'Notificações desativadas' }), {
          status: 200,
          headers: corsHeaders(env.ALLOWED_ORIGIN)
        });
      }

      if (evento === 'Login realizado' && !alertarLogin) {
        return new Response(JSON.stringify({ skipped: 'Alerta de login desativado' }), {
          status: 200,
          headers: corsHeaders(env.ALLOWED_ORIGIN)
        });
      }

      if (evento === 'Novo cadastro realizado' && !alertarNovoCadastro) {
        return new Response(JSON.stringify({ skipped: 'Alerta de cadastro desativado' }), {
          status: 200,
          headers: corsHeaders(env.ALLOWED_ORIGIN)
        });
      }

      // 3. Formata Data e Horário no fuso de Brasília (America/Sao_Paulo)
      const agora = new Date();
      const dataFormatada = agora.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
      const horaFormatada = agora.toLocaleTimeString('pt-BR', {
        timeZone: 'America/Sao_Paulo',
        hour: '2-digit',
        minute: '2-digit'
      });

      // 4. Dispara Template Oficial na WhatsApp Business Cloud API (Meta Graph API)
      const metaPayload = {
        messaging_product: 'whatsapp',
        to: numeroOficialSalao.replace(/\D/g, ''),
        type: 'template',
        template: {
          name: nomeTemplateMeta,
          language: { code: 'pt_BR' },
          components: [
            {
              type: 'body',
              parameters: [
                { type: 'text', text: nomeEstabelecimento },
                { type: 'text', text: nome || 'Cliente' },
                { type: 'text', text: telefone || 'Não informado' },
                { type: 'text', text: email || 'Não informado' },
                { type: 'text', text: evento },
                { type: 'text', text: dataFormatada },
                { type: 'text', text: horaFormatada }
              ]
            }
          ]
        }
      };

      const metaRes = await fetch(
        `https://graph.facebook.com/v21.0/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(metaPayload)
        }
      );

      const metaJson = await metaRes.json();
      return new Response(JSON.stringify({ sent: metaRes.ok, meta: metaJson }), {
        status: metaRes.ok ? 200 : 502,
        headers: corsHeaders(env.ALLOWED_ORIGIN)
      });
    } catch (err: any) {
      return new Response(JSON.stringify({ error: err.message }), {
        status: 500,
        headers: corsHeaders(env.ALLOWED_ORIGIN)
      });
    }
  }
};