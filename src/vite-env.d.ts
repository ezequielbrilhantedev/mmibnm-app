/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_FONTE_DADOS?: 'demo' | 'supabase';
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_CHAVE_PUBLICA?: string;
  /** Endereço base das partituras em PDF do Cantor Cristão (ex.: .../partituras/cc/). */
  readonly VITE_PARTITURAS_CC?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
