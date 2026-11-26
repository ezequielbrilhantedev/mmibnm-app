import type { FonteDeDados } from './fonte';
import { criarFonteDemo } from './demo/fonteDemo';
import { criarFonteSupabase } from './supabase/fonteSupabase';

function escolherFonte(): FonteDeDados {
  const tipo = import.meta.env.VITE_FONTE_DADOS ?? 'demo';
  if (tipo === 'supabase') {
    const url = import.meta.env.VITE_SUPABASE_URL;
    const chave = import.meta.env.VITE_SUPABASE_CHAVE_PUBLICA;
    if (!url || !chave) throw new Error('Defina VITE_SUPABASE_URL e VITE_SUPABASE_CHAVE_PUBLICA para usar o Supabase.');
    return criarFonteSupabase(url, chave);
  }
  return criarFonteDemo();
}

export const fonte: FonteDeDados = escolherFonte();
