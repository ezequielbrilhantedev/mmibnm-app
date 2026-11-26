// Calendário do ministério: tudo no fuso de São Paulo, não no fuso do aparelho.

export const FUSO = 'America/Sao_Paulo';

/** Data ISO (AAAA-MM-DD) de um instante, no fuso do ministério. */
export function dataISO(instante: Date = new Date()): string {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: FUSO,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(instante);
  const v = (t: string) => partes.find((p) => p.type === t)!.value;
  return `${v('year')}-${v('month')}-${v('day')}`;
}

/** Hora (0–23) de um instante no fuso do ministério. */
export function horaLocal(instante: Date = new Date()): number {
  return Number(new Intl.DateTimeFormat('en-GB', { timeZone: FUSO, hour: '2-digit', hourCycle: 'h23' }).format(instante));
}

function paraUTC(iso: string): Date {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(a!, m! - 1, d!));
}

function deUTC(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function somarDias(iso: string, dias: number): string {
  const d = paraUTC(iso);
  d.setUTCDate(d.getUTCDate() + dias);
  return deUTC(d);
}

/** 0 = domingo … 6 = sábado. */
export function diaDaSemana(iso: string): number {
  return paraUTC(iso).getUTCDay();
}

/** Segunda-feira da semana (a semana do ministério vai de segunda a domingo). */
export function inicioDaSemana(iso: string): string {
  const dia = diaDaSemana(iso);
  return somarDias(iso, dia === 0 ? -6 : 1 - dia);
}

export function fimDaSemana(iso: string): string {
  return somarDias(inicioDaSemana(iso), 6);
}

/** Semana ISO no formato "2026-W48". */
export function semanaISO(iso: string): string {
  const d = paraUTC(iso);
  const dia = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dia);
  const inicioAno = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const semana = Math.ceil(((d.getTime() - inicioAno.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(semana).padStart(2, '0')}`;
}

const DIAS_CURTOS = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
const DIAS = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
const DIAS_ABREV = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const MESES_CURTOS = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];

export function partes(iso: string) {
  const [a, m, d] = iso.split('-').map(Number);
  return { ano: a!, mes: m!, dia: d!, semana: diaDaSemana(iso) };
}

/** "DOM" */
export function diaCurto(iso: string): string {
  return DIAS_CURTOS[diaDaSemana(iso)]!;
}

/** "Domingo, 29/11" */
export function dataLonga(iso: string): string {
  const p = partes(iso);
  return `${DIAS[p.semana]}, ${String(p.dia).padStart(2, '0')}/${String(p.mes).padStart(2, '0')}`;
}

/** "Dom 29/11" */
export function dataCurta(iso: string): string {
  const p = partes(iso);
  return `${DIAS_ABREV[p.semana]} ${String(p.dia).padStart(2, '0')}/${String(p.mes).padStart(2, '0')}`;
}

/** "25 A 29 NOV" ou "28 NOV A 2 DEZ" */
export function periodoCurto(inicio: string, fim: string): string {
  const a = partes(inicio);
  const b = partes(fim);
  if (a.mes === b.mes) return `${a.dia} A ${b.dia} ${MESES_CURTOS[b.mes - 1]}`;
  return `${a.dia} ${MESES_CURTOS[a.mes - 1]} A ${b.dia} ${MESES_CURTOS[b.mes - 1]}`;
}

/** "25 a 29 de novembro" */
export function periodoLongo(inicio: string, fim: string): string {
  const a = partes(inicio);
  const b = partes(fim);
  if (a.mes === b.mes) return `${a.dia} a ${b.dia} de ${MESES[b.mes - 1]}`;
  return `${a.dia} de ${MESES[a.mes - 1]} a ${b.dia} de ${MESES[b.mes - 1]}`;
}

/** Saudação pelo horário de São Paulo. */
export function saudacao(instante: Date = new Date()): string {
  const h = horaLocal(instante);
  if (h < 5) return 'Boa noite';
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

/** Aniversário de hoje? `nascimento` em AAAA-MM-DD ou MM-DD. */
export function fazAniversario(nascimento: string | null | undefined, hoje: string): boolean {
  if (!nascimento) return false;
  return nascimento.slice(-5) === hoje.slice(5);
}

const MESES_PLANILHA: Record<string, number> = {
  jan: 1, fev: 2, feb: 2, mar: 3, abr: 4, apr: 4, mai: 5, may: 5, jun: 6, jul: 7,
  ago: 8, aug: 8, set: 9, sep: 9, out: 10, oct: 10, nov: 11, dez: 12, dec: 12,
};

/**
 * Datas como aparecem nas planilhas de escala: "7-Jun", "2-Aug", "07/06", "7 de junho", "07/06/26".
 * Sem ano, usa o ano de referência. Retorna AAAA-MM-DD ou null.
 */
export function lerDataDePlanilha(texto: string, anoReferencia: number): string | null {
  const t = texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
  let d: number | undefined;
  let m: number | undefined;
  let a: number | undefined;
  let r = /(\d{1,2})\s*(?:de\s+|[-/. ])\s*([a-z]{3})[a-z]*\.?(?:\s*(?:de\s+|[-/. ])\s*(\d{2,4}))?/.exec(t);
  if (r && MESES_PLANILHA[r[2]!]) {
    d = +r[1]!;
    m = MESES_PLANILHA[r[2]!];
    a = r[3] ? +r[3] : undefined;
  } else {
    r = /(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2,4}))?/.exec(t);
    if (!r) return null;
    d = +r[1]!;
    m = +r[2]!;
    a = r[3] ? +r[3] : undefined;
  }
  if (a !== undefined && a < 100) a += 2000;
  const ano = a ?? anoReferencia;
  if (!m || m < 1 || m > 12 || !d || d < 1 || d > 31) return null;
  const iso = `${ano}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  return deUTC(paraUTC(iso)) === iso ? iso : null;
}
