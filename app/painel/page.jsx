"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../lib/supabaseClient";
import { PRIORIDADES } from "../../lib/triagemConfig";

const ROTULOS = {
  nome: "Nome", idade: "Idade", queixa: "Queixa principal", duracao: "Duração",
  sintomas: "Sintomas", risco: "Ideação suicida/autolesão", impacto: "Impacto na rotina",
  apoio: "Rede de apoio", tratamento: "Tratamento anterior", extra: "Observações",
};

const STATUS = ["aguardando", "contatado", "agendado", "arquivado"];

export default function Painel() {
  const [usuario, setUsuario] = useState(null);
  const [triagens, setTriagens] = useState([]);
  const [aberto, setAberto] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const router = useRouter();

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push("/login"); return; }
      setUsuario(user);
      const { data } = await supabase
        .from("triagens")
        .select("*")
        .neq("status", "arquivado")
        .order("criado_em", { ascending: false });
      setTriagens(data || []);
      setCarregando(false);
    })();
  }, [router]);

  const registrarAuditoria = (acao, triagemId) =>
    supabase.from("auditoria").insert({ profissional_id: usuario?.id, acao, triagem_id: triagemId });

  const mudarStatus = async (id, status) => {
    setTriagens((t) => t.map((x) => (x.id === id ? { ...x, status } : x)));
    await supabase.from("triagens").update({ status }).eq("id", id);
    await registrarAuditoria("mudou_status:" + status, id);
  };

  const excluir = async (id) => {
    if (!confirm("Excluir permanentemente esta triagem? Esta ação atende a um pedido de exclusão de dados (LGPD) e não pode ser desfeita.")) return;
    setTriagens((t) => t.filter((x) => x.id !== id));
    await supabase.from("triagens").delete().eq("id", id);
    await registrarAuditoria("excluiu_triagem", id);
  };

  const sair = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  if (carregando) return <main className="container texto-sub">Carregando…</main>;

  const ordenadas = [...triagens].sort(
    (a, b) => PRIORIDADES[a.prioridade].ordem - PRIORIDADES[b.prioridade].ordem ||
      new Date(b.criado_em) - new Date(a.criado_em)
  );

  return (
    <div>
      <header className="cabecalho">
        <div style={{ maxWidth: 860, margin: "0 auto", display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <div>
            <div className="cabecalho-titulo" style={{ fontSize: 20 }}>Painel de triagens</div>
            <div className="cabecalho-sub">{usuario?.email}</div>
          </div>
          <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
            <Link href="/painel/ensino" className="botao-primario" style={{ background: "var(--sage)", textDecoration: "none" }}>
              Ensinar a IA
            </Link>
            <button className="botao-primario" style={{ background: "transparent", border: "1px solid #ffffff55" }} onClick={sair}>
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="container">
        <div style={{ display: "flex", gap: 16, marginBottom: 16, flexWrap: "wrap" }}>
          {Object.entries(PRIORIDADES).map(([nome, { cor }]) => (
            <span key={nome} className="texto-sub" style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
              <span style={{ width: 10, height: 10, borderRadius: "50%", background: cor }} />
              {nome}: <b style={{ color: "var(--ink)" }}>{triagens.filter((t) => t.prioridade === nome).length}</b>
            </span>
          ))}
        </div>

        {ordenadas.length === 0 && (
          <div className="cartao texto-sub" style={{ textAlign: "center", borderStyle: "dashed" }}>
            Nenhuma triagem ativa. Compartilhe o link <b>/triagem</b> com seus pacientes.
          </div>
        )}

        {ordenadas.map((t) => {
          const cor = PRIORIDADES[t.prioridade].cor;
          const exp = aberto === t.id;
          const r = t.respostas || {};
          return (
            <div key={t.id} className="cartao" style={{ padding: 0, borderLeft: `6px solid ${cor}`, overflow: "hidden" }}>
              <button
                onClick={() => setAberto(exp ? null : t.id)}
                style={{ width: "100%", background: "none", border: "none", textAlign: "left", padding: "14px 16px", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}
              >
                <span className="selo" style={{ background: cor }}>{t.prioridade}</span>
                {t.fora_do_escopo && <span className="selo" style={{ background: "var(--alta)" }}>fora do escopo</span>}
                {t.alerta_risco_textual && <span className="selo" style={{ background: "var(--emerg)" }}>risco no texto</span>}
                <span style={{ fontWeight: 700, fontSize: 15 }}>{r.nome}, {r.idade}</span>
                <span className="texto-sub" style={{ marginLeft: "auto", fontSize: 13 }}>
                  {new Date(t.criado_em).toLocaleString("pt-BR")} · {t.status}
                </span>
              </button>
              <div className="texto-sub" style={{ padding: "0 16px 12px" }}>{t.resumo}</div>

              {exp && (
                <div style={{ borderTop: "1px solid var(--line)", padding: 16, fontSize: 14 }}>
                  {t.escalado_por_regra && (
                    <div className="aviso vermelho">⚠ Prioridade elevada automaticamente pela regra de segurança (relato de risco), independentemente da análise da IA.</div>
                  )}
                  {t.alerta_risco_textual && (
                    <div className="aviso vermelho">⚠ A análise identificou indícios de risco no texto livre, mesmo sem marcação na pergunta objetiva. Revisar com atenção.</div>
                  )}
                  {t.fora_do_escopo && (
                    <div className="aviso ambar">⚠ Conteúdo sinalizado como fora do escopo (texto não relacionado ou tentativa de manipular o sistema). Revisar manualmente.</div>
                  )}

                  <p style={{ margin: "0 0 4px", fontWeight: 700 }}>Justificativa da classificação</p>
                  <p className="texto-sub" style={{ marginTop: 0 }}>{t.justificativa}</p>
                  <p className="texto-sub" style={{ fontSize: 12 }}>Classificação sugerida pela IA: {t.prioridade_ia}</p>

                  {(t.pontos_atencao || []).length > 0 && (
                    <>
                      <p style={{ margin: "12px 0 4px", fontWeight: 700 }}>Pontos de atenção</p>
                      {t.pontos_atencao.map((pt, i) => (
                        <p key={i} className="texto-sub" style={{ margin: "2px 0" }}>• {pt}</p>
                      ))}
                    </>
                  )}

                  <p style={{ margin: "12px 0 6px", fontWeight: 700 }}>Respostas do formulário</p>
                  {Object.entries(ROTULOS).map(([k, rotulo]) => (
                    <div key={k} style={{ display: "flex", gap: 8, lineHeight: 1.6 }}>
                      <span className="texto-sub" style={{ minWidth: 170, fontWeight: 500 }}>{rotulo}:</span>
                      <span>{Array.isArray(r[k]) ? r[k].join(", ") : (r[k] || "—")}</span>
                    </div>
                  ))}

                  <p className="texto-sub" style={{ fontSize: 12, marginTop: 12 }}>
                    ✓ Consentimento (LGPD): {new Date(t.consentimento_em).toLocaleString("pt-BR")}
                  </p>

                  <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
                    {STATUS.map((s) => (
                      <button key={s} className={`botao-suave ${t.status === s ? "ativo" : ""}`} onClick={() => mudarStatus(t.id, s)}>
                        {s}
                      </button>
                    ))}
                    <button
                      onClick={() => excluir(t.id)}
                      style={{ marginLeft: "auto", background: "none", border: "1px solid var(--line)", color: "var(--emerg)", padding: "8px 14px", borderRadius: 8, fontSize: 13 }}
                    >
                      Excluir (pedido LGPD)
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </main>
    </div>
  );
}
