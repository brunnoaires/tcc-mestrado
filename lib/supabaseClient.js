import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

// URL da função de servidor que processa as triagens
export const FUNCAO_ANALISE = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/analisar-triagem`;
