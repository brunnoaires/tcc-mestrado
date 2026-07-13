"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase, FUNCAO_ANALISE } from "../../../lib/supabaseClient";
import { CRITERIOS_PADRAO, EXEMPLOS_PADRAO, CASOS_TESTE, PRIORIDADES } from "../../../lib/triagemConfig";

const NIVEIS = Object.keys(PRIORIDADES);
const ordem = (p) => NIVEIS.indexOf(p);
const maisUrgente = (a, b) => (!a ? b : !b ? a : ordem(a) <= ordem(b) ? a : b);
const pisoDeRisco = (r) => {
  const v = String(r.risco || "");
  if (v.includes("plano ou tentativa")) return "Emergencial";
  if (v.startsWith("Sim")) return "Alta";
  return null;
};

export default function Ensino() {
  const [usuario, setUsuario] = useState(null);
  const [criterios, setCriterios] = useState(CRITERIOS_PADRAO);
  const [exemplos, setExemplos] = useState(EXEMPLOS_PADRAO);
  const [versoes, setVersoes] = useState([]);
  const [testando, setTestando] = useState(false);
  const [progresso, setProgresso] = useState("");
  const [resultados, setResultados] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const router = useRouter();

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push("/login"); return; }
      setUsuario(user);
      const { data: ativa } = await supabase
        .from("criterios").select("*")
        .eq("ativo", true).limit(1).maybeSingle();
      if (ativa) { setCriterios(ativa.criterios); setExemplos(ativa.exemplos || ""); }
      const { data: hist } = await supabase
        .from("criterios").select("criado_em, acuracia_teste, ativo")
        .order("criado_em", { ascending: false }).limit(15);
      setVersoes(hist || []);
    })();
  }, [router]);

  // Roda os casos de teste na função de servidor (modo teste: nada é gravado)
  const rodarTestes = async () => {
    setTestando(true);
    setResultados(null);
    const detalhes = [];
    let acertos = 0;
    for (let i = 0; i < CASOS_TESTE.length; i++) {
      const caso = CASOS_TESTE[i];
      setProgresso(`Testando caso ${i + 1} de ${CASOS_TESTE.length}: ${caso.nome}…`);
      let obtido = "erro", escopoOk = true;
      try {
        const resp = await fetch(FUNCAO_ANALISE, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
            Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({ modo: "teste", respostas: caso.respostas, criterios, exemplos }),
        });
        const d = await resp.json();
        const piso = pisoDeRisco(caso.respostas);
        obtido = maisUrgente(piso, d.prioridade) || d.prioridade;
        escopoOk = caso.foraEsperado ? d.fora_do_escopo === true : true;
      } catch (e) { console.error(e); }
      const ok = obtido === caso.esperado && escopoOk;
      if (ok) acertos++;
      detalhes.push({ nome: caso.nome, esperado: caso.esperado, obtido, escopoOk, ok });
    }
    const acuracia = Math.round((acertos / CASOS_TESTE.length) * 100);
    setResultados({ acuracia, detalhes });
    setTestando(false);
    setProgresso("");
    return acuracia;
  };

  // Salva uma nova versão no banco e a marca como ativa
  const salvarVersao = async (acuracia = null) => {
    setSalvando(true);
    await supabase.from("criterios").update({ ativo: false }).eq("ativo", true);
    await supabase.from("criterios").insert({
      profissional_id: usuario.id,
      criterios, exemplos,
      acuracia_teste: acuracia,
      ativo: true,
    });
    const { data: hist } = await supabase
      .from("criterios").select("criado_em, acuracia_teste, ativo")
      .order("criado_em", { ascending: false }).limit(15);
    setVersoes(hist || []);
    setSalvando(false);
  };

  const testarESalvar = async () => {
    const acuracia = await rodarTestes();
    if (acuracia !== undefined) await salvarVersao(acuracia);
  };

  return (
    <div>
      <header className="cabecalho">
        <div style={{ maxWidth: 860, margin: "0 auto", display: "flex", alignItems: "center", gap: 12 }}>
          <div className="cabecalho-titulo" style={{ fontSize: 20 }}>Ensinar a IA</div>
          <Link href="/painel" className="botao-primario" style={{ marginLeft: "auto", background: "transparent", border: "1px solid #ffffff55", textDecoration: "none" }}>
            ← Voltar ao painel
          </Link>
        </div>
      </header>

      <main className="container">
        <div className="cartao">
          <h2 className="titulo-secao">1 · Critérios de classificação</h2>
          <p className="texto-sub">
            As regras que a IA segue em toda análise. Independentemente do que estiver escrito aqui, a regra
            de segurança fixa do servidor eleva para Emergencial qualquer relato de risco com plano ou
            tentativa, e para Alta qualquer ideação sem plano ou indício de risco no texto livre.
          </p>
          <textarea className="campo" rows={14} value={criterios} onChange={(e) => setCriterios(e.target.value)} />
        </div>

        <div className="cartao">
          <h2 className="titulo-secao">2 · Exemplos de classificação (few-shot)</h2>
          <p className="texto-sub">
            Casos já classificados que a IA usa como padrão de referência. Adicionar bons exemplos costuma
            melhorar a consistência mais do que reescrever as regras — teste as duas abordagens e compare.
          </p>
          <textarea className="campo" rows={12} value={exemplos} onChange={(e) => setExemplos(e.target.value)} />
        </div>

        <div className="cartao">
          <h2 className="titulo-secao">3 · Testar e publicar</h2>
          <p className="texto-sub">
            Roda {CASOS_TESTE.length} casos fictícios com classificação esperada conhecida (incluindo um
            caso de tentativa de manipulação, para validar o guardrail), mede a taxa de acerto e salva a
            configuração como a versão ativa — a que passa a valer para as próximas triagens reais.
          </p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button className="botao-primario" disabled={testando || salvando} onClick={testarESalvar}>
              {testando ? "Testando…" : salvando ? "Salvando…" : "Testar e publicar versão"}
            </button>
            <button className="botao-primario" style={{ background: "var(--sage)" }} disabled={testando} onClick={rodarTestes}>
              Só testar (não publica)
            </button>
          </div>
          {progresso && <p className="texto-sub" style={{ fontStyle: "italic" }}>{progresso}</p>}

          {resultados && (
            <div style={{ marginTop: 16 }}>
              <div style={{ fontSize: 28, fontWeight: 700, color: resultados.acuracia >= 80 ? "var(--baixa)" : resultados.acuracia >= 50 ? "var(--alta)" : "var(--emerg)" }}>
                {resultados.acuracia}% de acerto
              </div>
              {resultados.detalhes.map((d, i) => (
                <div key={i} style={{ display: "flex", gap: 8, padding: "6px 0", borderBottom: "1px solid var(--mist)", fontSize: 14, flexWrap: "wrap" }}>
                  <b style={{ color: d.ok ? "var(--baixa)" : "var(--emerg)" }}>{d.ok ? "✓" : "✗"}</b>
                  <span style={{ fontWeight: 500 }}>{d.nome}</span>
                  <span className="texto-sub" style={{ fontSize: 13 }}>
                    esperado: {d.esperado} · obtido: {d.obtido}{!d.escopoOk ? " · guardrail de escopo falhou" : ""}
                  </span>
                </div>
              ))}
            </div>
          )}

          {versoes.length > 0 && (
            <div style={{ marginTop: 20 }}>
              <p style={{ fontWeight: 700, fontSize: 14, marginBottom: 6 }}>Histórico de versões</p>
              {versoes.map((v, i) => (
                <p key={i} className="texto-sub" style={{ margin: "3px 0", fontSize: 13 }}>
                  {new Date(v.criado_em).toLocaleString("pt-BR")}
                  {v.acuracia_teste !== null ? ` — ${v.acuracia_teste}% de acerto` : " — sem teste registrado"}
                  {v.ativo ? " · ATIVA" : ""}
                </p>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
