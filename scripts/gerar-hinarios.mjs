// Gera os hinários estáticos (public/data/hinarios/*.json) a partir dos dados do app antigo.
// Uso: node scripts/gerar-hinarios.mjs [pasta-do-app-antigo]   (padrão: ../mmibnmapp)
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const antigo = path.resolve(process.argv[2] ?? '../mmibnmapp');
const destino = path.resolve('public/data/hinarios');
fs.mkdirSync(destino, { recursive: true });

function carregar(arquivo, global) {
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(antigo, arquivo), 'utf8'), ctx);
  const dados = ctx.window[global];
  if (!Array.isArray(dados)) throw new Error(`${arquivo}: window.${global} não encontrado`);
  return dados;
}

function limpar(h) {
  return {
    numero: h.n,
    titulo: String(h.titulo).trim(),
    tom: h.tom || '',
    ritmo: h.ritmo || '',
    creditos: Array.isArray(h.creditos) ? h.creditos : [],
    partes: (h.partes || []).map((p) => ({ tipo: p.tipo === 'coro' ? 'coro' : 'estrofe', linhas: p.linhas || [] })),
  };
}

const hinarios = [
  { id: 'cc', nome: 'Cantor Cristão', arquivo: 'hinos.js', global: 'HINOS' },
  { id: 'harpa', nome: 'Harpa Cristã', arquivo: 'harpa_data.js', global: 'HARPA' },
];

for (const h of hinarios) {
  const hinos = carregar(h.arquivo, h.global).map(limpar).sort((a, b) => a.numero - b.numero);
  const versao = new Date().toISOString().slice(0, 10);
  fs.writeFileSync(path.join(destino, `${h.id}.json`), JSON.stringify({ id: h.id, nome: h.nome, versao, hinos }));
  console.log(`${h.id}: ${hinos.length} hinos`);
}
